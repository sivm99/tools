import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";

export const IS_PROD = process.env.NODE_ENV === "production";

export const PORT = Number(process.env.PORT ?? 4310);

export const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  (IS_PROD
    ? "https://tools.hishivam.com"
    : "http://localhost:3310,http://127.0.0.1:3310")
).split(",");

if (IS_PROD && !process.env.APP_SECRET)
  throw new Error("APP_SECRET is required in production");
export const APP_SECRET = process.env.APP_SECRET || "dev-secret";

export const ENGINE_PATH =
  process.env.ENGINE_PATH ||
  join(import.meta.dir, "../../../engine/target/release/tools-engine");

export const WORK_DIR = process.env.WORK_DIR || join(tmpdir(), "tools-jobs");

/** Shared drawings live here. Tests keep them in memory. */
export const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.NODE_ENV === "test" ? ":memory:" : "./data");

export const ENGINE_SLOTS = Number(
  process.env.ENGINE_SLOTS ?? Math.max(1, availableParallelism() - 1),
);

export const N3Y = {
  url: process.env.N3Y_API_URL || "",
  key: process.env.N3Y_API_KEY || "",
};

/** Multiplies every rate limit. Only for development, where all tabs share one address. */
export const LIMIT_SCALE = IS_PROD ? 1 : Number(process.env.LIMIT_SCALE ?? 1);
