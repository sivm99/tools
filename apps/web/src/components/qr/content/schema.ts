import { z } from "zod";

export const TYPES = [
  "website",
  "text",
  "upi",
  "phone",
  "sms",
  "whatsapp",
  "email",
  "wifi",
  "contact",
  "event",
  "map",
  "app",
  "crypto",
] as const;
export type QrType = (typeof TYPES)[number];

export const COINS = [
  "bitcoin",
  "ethereum",
  "solana",
  "litecoin",
  "dogecoin",
] as const;
export type Coin = (typeof COINS)[number];

/** A hand-written `?amount=120` arrives as a number. */
const text = (max: number) =>
  z
    .preprocess(
      (value) => (typeof value === "number" ? String(value) : value),
      z.string().max(max),
    )
    .default("");

/**
 * What goes in the code. Only lengths are checked here, so a half-typed value still lands in the URL;
 * whether it makes sense is for the checks in `fields.ts`.
 */
export const zContent = z.object({
  type: z.enum(TYPES).default("website"),
  url: text(2000),
  text: text(2000),

  vpa: text(120),
  payee: text(80),
  amount: text(12),
  note: text(80),

  phone: text(24),
  message: text(700),
  email: text(254),
  subject: text(200),
  body: text(1000),

  ssid: text(64),
  security: z.enum(["WPA", "WEP", "nopass"]).default("WPA"),
  hidden: z.boolean().default(false),

  first: text(60),
  last: text(60),
  org: text(100),
  job: text(100),
  site: text(300),
  address: text(200),

  title: text(150),
  start: text(16),
  end: text(16),
  allDay: z.boolean().default(false),
  place: text(300),
  details: text(500),

  mapAs: z.enum(["google", "geo"]).default("google"),
  store: z.enum(["google", "apple"]).default("google"),
  app: text(300),

  coin: z.enum(COINS).default("bitcoin"),
  wallet: text(120),
  coinAmount: text(30),
});

export type Content = z.infer<typeof zContent>;
/** The Wi-Fi password never enters the form or the URL, so it travels next to it. */
export type FullContent = Content & { wifiPassword: string };

export const emptyContent: FullContent = {
  ...zContent.parse({}),
  wifiPassword: "",
};
