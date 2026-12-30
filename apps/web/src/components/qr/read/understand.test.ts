import { expect, test } from "bun:test";

import { encodeContent } from "../content/encode";
import { emptyContent, type FullContent } from "../content/schema";
import { lookAtLink } from "./look-at-link";
import { understand } from "./understand";

const CASES: Partial<FullContent>[] = [
  { type: "website", url: "https://hishivam.com/a?b=1+2" },
  { type: "text", text: "Just: some; text\n\nनमस्ते" },
  {
    type: "upi",
    vpa: "shop@okaxis",
    payee: "Tea & Co",
    amount: "1250.50",
    note: "Table 4 + 5",
  },
  { type: "phone", phone: "+919876543210" },
  { type: "sms", phone: "+919876543210", message: "Hello: there?" },
  { type: "whatsapp", phone: "+919876543210", message: "50% & more" },
  { type: "email", email: "a+b@c.in", subject: "Hi & bye", body: "one\ntwo" },
  { type: "wifi", ssid: 'Caf;e: "1"', security: "WPA", hidden: true },
  {
    type: "contact",
    first: "Asha",
    last: "Rao; Jr",
    org: "A, B",
    job: "Boss",
    phone: "+919876543210",
    email: "a@b.in",
    site: "https://b.in",
    address: "1; Long Street, Pune\nIndia",
  },
  {
    type: "event",
    title: "Launch, day",
    start: "2026-12-31T09:30",
    end: "2026-12-31T10:30",
    place: "Pune",
    details: "a\nb",
  },
  {
    type: "event",
    title: "Holiday",
    start: "2026-12-31",
    end: "2027-01-02",
    allDay: true,
  },
  { type: "map", place: "18.9220, 72.8347", mapAs: "geo" },
  {
    type: "crypto",
    coin: "ethereum",
    wallet: `0x${"ab".repeat(20)}`,
    coinAmount: "1.5",
  },
];

for (const values of CASES)
  test(`${values.type} survives the round trip`, () => {
    const full = {
      ...emptyContent,
      wifiPassword: String.raw`p;a\ss:"`,
      ...values,
    };
    const text = encodeContent(full)!;
    expect(text).toBeTruthy();
    const found = understand(text);
    expect(found.type).toBe(values.type!);
    expect(found.again).toMatchObject(values);
    expect(
      encodeContent({
        ...full,
        ...emptyContent,
        wifiPassword: full.wifiPassword,
        ...found.again,
      }),
    ).toBe(text);
  });

test("a Wi-Fi password is shown but never handed on", () => {
  const found = understand(String.raw`WIFI:S:Home;T:WPA;P:se\;cret;;`);
  expect(found.rows).toContainEqual({
    label: "Password",
    value: "se;cret",
    secret: true,
  });
  expect(JSON.stringify(found.again)).not.toContain("cret");
});

test("other makers' formats", () => {
  expect(understand("MECARD:N:Rao,Asha;TEL:98765;;").again).toMatchObject({
    first: "Asha",
    last: "Rao",
  });
  expect(
    understand("MATMSG:TO:a@b.in;SUB:Hi;BODY:There;;").again,
  ).toMatchObject({ email: "a@b.in", body: "There" });
  expect(understand("sms:+9198765?body=Hi%20you").again).toMatchObject({
    phone: "+9198765",
    message: "Hi you",
  });
  expect(
    understand(
      "BEGIN:VCARD\nVERSION:3.0\nFN:Only Name\nitem1.TEL;TYPE=CELL:98765\nEND:VCARD",
    ).again,
  ).toMatchObject({
    first: "Only Name",
    phone: "98765",
  });
});

test("only web links are links", () => {
  for (const text of [
    "javascript:alert(1)",
    "data:text/html,x",
    "upi://pay?pa=a@b",
    "intent://x",
  ])
    expect(lookAtLink(text)).toBeNull();
  expect(understand("javascript:alert(1)").type).toBe("text");
});

test("the real owner of a link stands out", () => {
  expect(lookAtLink("https://www.sbi.co.in.pay-now.xyz/login")).toMatchObject({
    before: "https://www.sbi.co.in.",
    domain: "pay-now.xyz",
    after: "/login",
  });
  expect(lookAtLink("https://www.onlinesbi.co.in/")).toMatchObject({
    domain: "onlinesbi.co.in",
    after: "",
  });
  expect(lookAtLink("http://google.com@1.2.3.4/")!.warnings).toHaveLength(3);
  expect(lookAtLink("https://bit.ly/x")!.warnings).toHaveLength(1);
});
