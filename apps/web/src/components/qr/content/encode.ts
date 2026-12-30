import { vCard, vEvent } from "./cards";
import {
  isCoinAmount,
  isEmail,
  isVpa,
  isWallet,
  toAppId,
  toCoordinates,
  toPhone,
  toRupees,
  toUrl,
  toWhatsApp,
} from "./fields";
import { emptyContent, type FullContent, type QrType } from "./schema";

const wifiEscape = (value: string) =>
  value.replace(/[\\;,:"]/g, String.raw`\$&`);

/** `encodeURIComponent` with mail line breaks. URLSearchParams would write spaces as +. */
const query = (values: Record<string, string>) => {
  const pairs = Object.entries(values)
    .filter(([, value]) => value.trim())
    .map(
      ([key, value]) =>
        `${key}=${encodeURIComponent(value.trim().replace(/\r?\n/g, "\r\n"))}`,
    );
  return pairs.length ? `?${pairs.join("&")}` : "";
};

/** Whole units to the smallest one, without floating point. */
function toWei(amount: string) {
  const [whole = "0", part = ""] = amount.trim().split(".");
  return String(BigInt(whole + part.padEnd(18, "0")));
}

/** `false` when a box that may stay empty holds something that isn't valid. */
const optional = (value: string, ok: (value: string) => unknown) =>
  !value.trim() || !!ok(value);

const ENCODERS: Record<
  QrType,
  (c: FullContent) => string | false | null | undefined
> = {
  website: (c) => toUrl(c.url),
  text: (c) => c.text.trim() && c.text,
  upi: (c) => {
    if (!isVpa(c.vpa) || !optional(c.amount, toRupees)) return null;
    const rest = query({
      pn: c.payee,
      am: toRupees(c.amount) ?? "",
      cu: "INR",
      tn: c.note,
    });
    // The @ stays as it is: some payment apps don't decode %40.
    return `upi://pay?pa=${c.vpa.trim()}&${rest.slice(1)}`;
  },
  phone: (c) => {
    const phone = toPhone(c.phone);
    return phone && `tel:${phone}`;
  },
  sms: (c) => {
    const phone = toPhone(c.phone);
    return phone && `SMSTO:${phone}:${c.message.trim()}`;
  },
  whatsapp: (c) => {
    const phone = toWhatsApp(c.phone);
    return phone && `https://wa.me/${phone}${query({ text: c.message })}`;
  },
  email: (c) =>
    isEmail(c.email) &&
    `mailto:${encodeURIComponent(c.email.trim()).replace("%40", "@")}${query({ subject: c.subject, body: c.body })}`,
  wifi: (c) => {
    const open = c.security === "nopass";
    if (!c.ssid || (!open && !c.wifiPassword)) return null;
    const password = open ? "" : `P:${wifiEscape(c.wifiPassword)};`;
    return `WIFI:T:${c.security};S:${wifiEscape(c.ssid)};${password}${c.hidden ? "H:true;" : ""};`;
  },
  contact: (c) => {
    if (![c.first, c.last, c.org].some((v) => v.trim())) return null;
    const good =
      optional(c.phone, toPhone) &&
      optional(c.email, isEmail) &&
      optional(c.site, toUrl);
    return (
      good &&
      vCard(c, { phone: toPhone(c.phone) ?? "", site: toUrl(c.site) ?? "" })
    );
  },
  event: vEvent,
  map: (c) => {
    const place = c.place.trim();
    const at = toCoordinates(place);
    if (c.mapAs === "geo") return at && `geo:${at.join(",")}`;
    return (
      place &&
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(at?.join(",") ?? place)}`
    );
  },
  app: (c) => {
    const id = toAppId(c.store, c.app);
    if (!id) return null;
    return c.store === "apple"
      ? `https://apps.apple.com/app/id${id}`
      : `https://play.google.com/store/apps/details?id=${id}`;
  },
  crypto: (c) => {
    const { coin, coinAmount } = c;
    if (!isWallet(coin, c.wallet) || !optional(coinAmount, isCoinAmount))
      return null;
    const amount = coinAmount.trim();
    const extra =
      amount &&
      (coin === "ethereum" ? `?value=${toWei(amount)}` : `?amount=${amount}`);
    return `${coin}:${c.wallet.trim()}${extra}`;
  },
};

/** The text of the code, or null while something is missing or wrong. */
export const encodeContent = (c: FullContent) => ENCODERS[c.type](c) || null;

const SAMPLES: Record<QrType, Partial<FullContent>> = {
  website: { url: "https://tools.hishivam.com" },
  text: { text: "Anything you type" },
  upi: { vpa: "name@bank", payee: "Your name" },
  phone: { phone: "+910000000000" },
  sms: { phone: "+910000000000", message: "Hello" },
  whatsapp: { phone: "+910000000000" },
  email: { email: "you@example.com" },
  wifi: { ssid: "Your network", wifiPassword: "password" },
  contact: { first: "Your", last: "Name", phone: "+910000000000" },
  event: { title: "Your event", start: "2027-01-01T10:00" },
  map: { place: "18.9220, 72.8347" },
  app: { app: "com.example.app" },
  crypto: { wallet: "1BoatSLRHtKNngkdXEeobR76b53LETtpyT" },
};

/** Stands in on the canvas until the real thing is filled in. */
export const sampleOf = (type: QrType) =>
  encodeContent({ ...emptyContent, type, ...SAMPLES[type] })!;
