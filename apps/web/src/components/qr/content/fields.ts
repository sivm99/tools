import { z } from "zod";

import type { Coin } from "./schema";

/** An empty box is never an error, only something still to fill in. */
const rule = (ok: (value: string) => boolean, message: string) =>
  z.string().refine((value) => !value.trim() || ok(value.trim()), message);

/** "hishivam.com" is fine: people don't type https://. */
export function toUrl(value: string): string | null {
  const typed = value.trim();
  if (!typed || /\s/.test(typed)) return null;
  const full = /^[a-z][a-z\d+.-]*:\/\//i.test(typed)
    ? typed
    : `https://${typed}`;
  const url = URL.parse(full);
  if (!url || !/^https?:$/.test(url.protocol)) return null;
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
  return typed === full || url.pathname !== "/" || url.search || url.hash
    ? full
    : url.origin;
}

/** Digits and a leading +, or null when it can't be a phone number. */
export function toPhone(value: string): string | null {
  const phone = value.replace(/[\s().-]/g, "").replace(/^00/, "+");
  return /^\+?\d{3,15}$/.test(phone) ? phone : null;
}

/** WhatsApp wants the country code; ten digits alone are taken as an Indian mobile. */
export function toWhatsApp(value: string): string | null {
  const phone = toPhone(value)?.replace(/^\+/, "");
  if (!phone) return null;
  if (/^0?[6-9]\d{9}$/.test(phone)) return `91${phone.slice(-10)}`;
  return phone.length >= 8 && !phone.startsWith("0") ? phone : null;
}

const money = (value: string) => value.replaceAll(",", "");
export function toRupees(value: string): string | null {
  const amount = money(value.trim());
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) return null;
  const rupees = Number(amount);
  return rupees > 0 && rupees <= 1_000_000 ? rupees.toFixed(2) : null;
}

export function toCoordinates(value: string): [string, string] | null {
  const match = /^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(
    value.trim(),
  );
  if (!match) return null;
  const [, lat = "", lng = ""] = match;
  return Math.abs(+lat) <= 90 && Math.abs(+lng) <= 180 ? [lat, lng] : null;
}

/** Takes a store link or the bare id. */
export function toAppId(store: "google" | "apple", value: string) {
  const typed = value.trim();
  if (store === "apple") return /(?:^|\/id|^id)(\d{6,12})\b/.exec(typed)?.[1];
  const id = /[?&]id=([\w.]+)/.exec(typed)?.[1] ?? typed;
  return /^[a-z]\w*(\.[a-z]\w*)+$/i.test(id) ? id : undefined;
}

const WALLETS: Record<Coin, RegExp> = {
  bitcoin: /^([13][1-9A-HJ-NP-Za-km-z]{25,34}|bc1[02-9ac-hj-np-z]{11,71})$/,
  ethereum: /^0x[\da-f]{40}$/i,
  solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  litecoin: /^([LM3][1-9A-HJ-NP-Za-km-z]{25,34}|ltc1[02-9ac-hj-np-z]{11,71})$/,
  dogecoin: /^[DA9][1-9A-HJ-NP-Za-km-z]{25,34}$/,
};
export const isWallet = (coin: Coin, value: string) =>
  WALLETS[coin].test(value.trim());

export const isVpa = (value: string) =>
  /^[a-z\d][a-z\d._-]{1,255}@[a-z][a-z\d]{1,63}$/i.test(value.trim());
export const isEmail = (value: string) =>
  z.email().safeParse(value.trim()).success;
export const isCoinAmount = (value: string) =>
  /^\d+(\.\d{1,18})?$/.test(value.trim()) && Number(value) > 0;

export const check = {
  url: rule((v) => !!toUrl(v), "That isn't a web address"),
  vpa: rule(isVpa, "A UPI ID looks like name@bank"),
  amount: rule(
    (v) => !!toRupees(v),
    "Enter an amount in rupees, up to 10,00,000",
  ),
  phone: rule((v) => !!toPhone(v), "That isn't a phone number"),
  whatsapp: rule(
    (v) => !!toWhatsApp(v),
    "Include the country code, like +91 98765 43210",
  ),
  email: rule(isEmail, "That isn't an email address"),
  geo: rule(
    (v) => !!toCoordinates(v),
    "Any maps app needs coordinates, like 18.9220, 72.8347",
  ),
  app: (store: "google" | "apple") =>
    rule(
      (v) => !!toAppId(store, v),
      store === "apple"
        ? "Paste the App Store link, or the number in it"
        : "Paste the Play Store link, or an id like com.example.app",
    ),
  wallet: (coin: Coin) =>
    rule((v) => isWallet(coin, v), `That isn't a ${coin} address`),
  coinAmount: rule(isCoinAmount, "Enter an amount, like 0.05"),
};
