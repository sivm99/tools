import { describe, expect, test } from "bun:test";

import { fold } from "./cards";
import { encodeContent } from "./encode";
import { check, toCoordinates, toUrl, toWhatsApp } from "./fields";
import { emptyContent, type FullContent } from "./schema";

const make = (values: Partial<FullContent>) =>
  encodeContent({ ...emptyContent, ...values });

describe("links and numbers", () => {
  test("websites", () => {
    expect(toUrl("hishivam.com")).toBe("https://hishivam.com");
    expect(toUrl("hishivam.com/a?b=c")).toBe("https://hishivam.com/a?b=c");
    expect(toUrl("http://a.in/")).toBe("http://a.in/");
    for (const bad of [
      "",
      "hello",
      "javascript:alert(1)",
      "ftp://a.in",
      "a b.in",
    ])
      expect(toUrl(bad)).toBeNull();
  });

  test("phone, SMS and WhatsApp", () => {
    expect(make({ type: "phone", phone: "+91 98765-43210" })).toBe(
      "tel:+919876543210",
    );
    expect(make({ type: "sms", phone: "9876543210", message: "a:b" })).toBe(
      "SMSTO:9876543210:a:b",
    );
    expect(toWhatsApp("98765 43210")).toBe("919876543210");
    expect(toWhatsApp("+1 415 555 0100")).toBe("14155550100");
    expect(
      make({ type: "whatsapp", phone: "+919876543210", message: "50% & more" }),
    ).toBe("https://wa.me/919876543210?text=50%25%20%26%20more");
  });

  test("email", () =>
    expect(
      make({
        type: "email",
        email: "a+b@c.in",
        subject: "Hi & bye",
        body: "one\ntwo",
      }),
    ).toBe("mailto:a%2Bb@c.in?subject=Hi%20%26%20bye&body=one%0D%0Atwo"));

  test("places", () => {
    expect(toCoordinates("18.9220, 72.8347")).toEqual(["18.9220", "72.8347"]);
    expect(toCoordinates("98, 200")).toBeNull();
    expect(make({ type: "map", place: "18.9,72.8", mapAs: "geo" })).toBe(
      "geo:18.9,72.8",
    );
    expect(make({ type: "map", place: "Mumbai", mapAs: "geo" })).toBeNull();
  });

  test("apps by link or id", () => {
    const play = "https://play.google.com/store/apps/details?id=com.a.b";
    expect(make({ type: "app", app: `${play}&hl=en` })).toBe(play);
    expect(
      make({
        type: "app",
        store: "apple",
        app: "https://apps.apple.com/in/app/x/id310633997",
      }),
    ).toBe("https://apps.apple.com/app/id310633997");
  });
});

describe("UPI", () => {
  const upi = { type: "upi", vpa: "shop.one@okaxis" } as const;
  test("encodes names and notes, keeps the @", () =>
    expect(
      make({ ...upi, payee: "Tea & Co", amount: "1,250.5", note: "Table 4" }),
    ).toBe(
      "upi://pay?pa=shop.one@okaxis&pn=Tea%20%26%20Co&am=1250.50&cu=INR&tn=Table%204",
    ));
  test("leaves out what is empty", () =>
    expect(make(upi)).toBe("upi://pay?pa=shop.one@okaxis&cu=INR"));
  test("checks the ID and the amount", () => {
    for (const vpa of [
      "name",
      "name@",
      "@bank",
      "a b@bank",
      "name@bank.com",
      "n@me@bank",
    ])
      expect(check.vpa.safeParse(vpa).success).toBe(false);
    expect(make({ ...upi, amount: "0" })).toBeNull();
    expect(make({ ...upi, amount: "1.234" })).toBeNull();
  });
});

describe("Wi-Fi", () => {
  test("escapes the special characters", () =>
    expect(
      make({
        type: "wifi",
        ssid: 'Caf;e "1"',
        wifiPassword: String.raw`a\b:c,d`,
      }),
    ).toBe(String.raw`WIFI:T:WPA;S:Caf\;e \"1\";P:a\\b\:c\,d;;`));
  test("open and hidden networks", () =>
    expect(
      make({
        type: "wifi",
        ssid: "Open",
        security: "nopass",
        hidden: true,
        wifiPassword: "old",
      }),
    ).toBe("WIFI:T:nopass;S:Open;H:true;;"));
  test("waits for the password", () =>
    expect(make({ type: "wifi", ssid: "x" })).toBeNull());
});

describe("contact and event", () => {
  test("a contact waits for a real number", () =>
    expect(
      make({
        type: "contact",
        first: "Asha",
        last: "Rao; Jr",
        org: "A, B",
        phone: "98",
        email: "a@b.in",
        site: "b.in",
      }),
    ).toBeNull());
  test("vCard escapes", () =>
    expect(
      make({
        type: "contact",
        first: "Asha",
        last: "Rao; Jr",
        org: "A, B",
        phone: "+91 98765",
        email: "a@b.in",
        site: "b.in",
      }),
    ).toBe(
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        String.raw`N:Rao\; Jr;Asha;;;`,
        String.raw`FN:Asha Rao\; Jr`,
        String.raw`ORG:A\, B`,
        "TEL;TYPE=CELL:+9198765",
        "EMAIL:a@b.in",
        "URL:https://b.in",
        "END:VCARD",
      ].join("\r\n"),
    ));
  test("folds at 75 bytes without cutting a character", () => {
    const line = `NOTE:${"नमस्ते".repeat(20)}`;
    const folded = fold(line).split("\r\n");
    for (const part of folded)
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.map((part, i) => (i ? part.slice(1) : part)).join("")).toBe(
      line,
    );
  });

  const event = {
    type: "event",
    title: "Launch, day",
    start: "2026-12-31T09:30",
  } as const;
  test("local time stays local", () => {
    const ics = make({ ...event, end: "2026-12-31T10:00", details: "a\nb" })!;
    expect(ics).toContain("DTSTART:20261231T093000\r\nDTEND:20261231T100000");
    expect(ics).toContain(String.raw`SUMMARY:Launch\, day`);
    expect(ics).toContain(String.raw`DESCRIPTION:a\nb`);
  });
  test("all-day ends the next morning", () =>
    expect(make({ ...event, allDay: true })).toContain(
      "DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101",
    ));
  test("can't end before it starts", () =>
    expect(make({ ...event, end: "2026-12-30T10:00" })).toBeNull());
});

test("crypto amounts", () => {
  const wallet = `0x${"ab".repeat(20)}`;
  expect(
    make({ type: "crypto", coin: "ethereum", wallet, coinAmount: "1.5" }),
  ).toBe(`ethereum:${wallet}?value=1500000000000000000`);
  expect(make({ type: "crypto", coin: "bitcoin", wallet })).toBeNull();
});
