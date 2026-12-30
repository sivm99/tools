import type { Coin, Content, QrType } from "../content/schema";
import { COINS } from "../content/schema";
import {
  readEvent,
  readMeCard,
  readUri,
  readVCard,
  semicolonFields,
} from "./parse";

export type Row = {
  label: string;
  value: string;
  /** Hidden until asked for. */
  secret?: boolean;
};
export type Found = {
  type: QrType;
  rows: Row[];
  /** Fills in the QR maker. A Wi-Fi password is never in here. */
  again: Partial<Content>;
};

const rows = (...list: (Row | false)[]) =>
  list.filter((row): row is Row => !!row && !!row.value.trim());
const row = (label: string, value = ""): Row => ({ label, value });

function wifi(text: string): Found {
  const f = semicolonFields(text);
  const open = !f.T || /^nopass$/i.test(f.T);
  const security = open ? "nopass" : /^wep$/i.test(f.T!) ? "WEP" : "WPA";
  const hidden = /^true$/i.test(f.H ?? "");
  return {
    type: "wifi",
    rows: rows(
      row("Network", f.S),
      { label: "Password", value: f.P ?? "", secret: true },
      row("Security", open ? "Open, no password" : f.T),
      hidden && row("Hidden", "Yes, it won't show in the list"),
    ),
    again: { type: "wifi", ssid: f.S ?? "", security, hidden },
  };
}

function contact(c: Partial<Content>): Found {
  return {
    type: "contact",
    rows: rows(
      row("Name", `${c.first ?? ""} ${c.last ?? ""}`.trim()),
      row("Company", c.org),
      row("Job", c.job),
      row("Phone", c.phone),
      row("Email", c.email),
      row("Website", c.site),
      row("Address", c.address),
    ),
    again: c,
  };
}

const showDate = (value = "") =>
  value &&
  new Date(value.length === 10 ? `${value}T00:00` : value).toLocaleString(
    undefined,
    value.length === 10
      ? { dateStyle: "full" }
      : { dateStyle: "full", timeStyle: "short" },
  );

function event(text: string): Found {
  const e = readEvent(text);
  return {
    type: "event",
    rows: rows(
      row("Event", e.title),
      row("Starts", showDate(e.start)),
      row("Ends", showDate(e.end)),
      row("Place", e.place),
      row("Details", e.details),
    ),
    again: e,
  };
}

function upi(text: string): Found {
  const { values: v } = readUri(text);
  const amount = Number(v.am) > 0 ? v.am! : "";
  return {
    type: "upi",
    rows: rows(
      row("Pay to", v.pn),
      row("UPI ID", v.pa),
      row(
        "Amount",
        amount &&
          `₹${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      ),
      row("Note", v.tn),
    ),
    again: {
      type: "upi",
      vpa: v.pa ?? "",
      payee: v.pn ?? "",
      amount,
      note: v.tn ?? "",
    },
  };
}

function sms(text: string): Found {
  const [, phone = "", query, plain = ""] =
    /^sms(?:to)?:([^:?]*)(?:\?(.*)|:(.*))?$/is.exec(text) ?? [];
  const message = query ? (readUri(text).values.body ?? "") : plain;
  return {
    type: "sms",
    rows: rows(row("To", phone), row("Message", message)),
    again: { type: "sms", phone, message },
  };
}

function email(text: string): Found {
  const old = /^matmsg:/i.test(text) ? semicolonFields(text) : null;
  const { target, values } = readUri(text);
  const again = old
    ? { email: old.TO ?? "", subject: old.SUB ?? "", body: old.BODY ?? "" }
    : {
        email: target,
        subject: values.subject ?? "",
        body: (values.body ?? "").replaceAll("\r\n", "\n"),
      };
  return {
    type: "email",
    rows: rows(
      row("To", again.email),
      row("Subject", again.subject),
      row("Message", again.body),
    ),
    again: { type: "email", ...again },
  };
}

function phone(text: string): Found {
  const number = readUri(text).target;
  return {
    type: "phone",
    rows: rows(row("Number", number)),
    again: { type: "phone", phone: number },
  };
}

function geo(text: string): Found {
  const { target, values } = readUri(text);
  const place = target.split(";")[0]!.split(",").slice(0, 2).join(", ");
  return {
    type: "map",
    rows: rows(row("Coordinates", place), row("Place", values.q)),
    again: { type: "map", place, mapAs: "geo" },
  };
}

function fromWei(value: string) {
  if (!/^\d+$/.test(value)) return value;
  const digits = value.padStart(19, "0");
  return `${digits.slice(0, -18)}.${digits.slice(-18)}`.replace(/\.?0+$/, "");
}

function crypto(text: string, coin: Coin): Found {
  const { target, values } = readUri(text);
  const wallet = target.replace(/^pay-/, "").split("@")[0]!;
  const coinAmount = values.value
    ? fromWei(values.value)
    : (values.amount ?? "");
  return {
    type: "crypto",
    rows: rows(
      row("Coin", coin[0]!.toUpperCase() + coin.slice(1)),
      row("Address", wallet),
      row("Amount", coinAmount),
    ),
    again: { type: "crypto", coin, wallet, coinAmount },
  };
}

function link(text: string): Found {
  const chat = /^https:\/\/wa\.me\/(\d+)/.exec(text);
  if (!chat)
    return {
      type: "website",
      rows: rows(row("Link", text)),
      again: { type: "website", url: text },
    };
  const [phone, message] = [`+${chat[1]}`, readUri(text).values.text ?? ""];
  return {
    type: "whatsapp",
    rows: rows(row("Chat with", phone), row("Message", message)),
    again: { type: "whatsapp", phone, message },
  };
}

/** What a code means. Everything in it is a stranger's text: show it, never run or open it unasked. */
export function understand(raw: string): Found {
  const text = raw.trim();
  if (/^wifi:/i.test(text)) return wifi(text);
  if (/^begin:vcard/i.test(text)) return contact(readVCard(text));
  if (/^mecard:/i.test(text)) return contact(readMeCard(text));
  if (/^begin:(vcalendar|vevent)/i.test(text)) return event(text);
  if (/^upi:\/\/pay/i.test(text)) return upi(text);
  if (/^sms(to)?:/i.test(text)) return sms(text);
  if (/^(mailto|matmsg):/i.test(text)) return email(text);
  if (/^tel:/i.test(text)) return phone(text);
  if (/^geo:/i.test(text)) return geo(text);
  const coin = COINS.find((c) => text.toLowerCase().startsWith(`${c}:`));
  if (coin) return crypto(text, coin);
  if (/^https?:\/\/\S+$/i.test(text) && URL.canParse(text)) return link(text);
  return {
    type: "text",
    rows: rows(row("Text", raw)),
    again: { type: "text", text: raw },
  };
}
