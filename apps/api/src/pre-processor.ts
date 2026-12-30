import { LIMIT_SCALE } from "$/env";
import { AppError } from "$/lib/errors";
import {
  type Limit,
  rateLimitService,
} from "$/lib/services/rate-limit-service";
import { visitorService } from "$/lib/services/visitor-service";
import { MAX_REQUEST, MB } from "$/lib/tools/common";
import { clientKey } from "$/lib/utils/client-ip";
import Elysia from "elysia";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const MAX_DRAWING_REQUEST = 2 * MB;

type Rule = {
  prefix: string;
  /** Every method when left out */
  method?: string;
  name: string;
  limits: Limit[];
  maxBody?: number;
};
const LIMITS: Rule[] = [
  {
    prefix: "/api/session",
    name: "session",
    limits: [{ max: 30, windowMs: MINUTE }],
  },
  {
    prefix: "/api/links/status",
    name: "session",
    limits: [{ max: 30, windowMs: MINUTE }],
  },
  {
    prefix: "/api/pdf",
    name: "pdf",
    limits: [
      { max: 20, windowMs: MINUTE },
      { max: 400, windowMs: DAY },
    ],
  },
  {
    prefix: "/api/image",
    name: "image",
    limits: [
      { max: 120, windowMs: MINUTE },
      { max: 2000, windowMs: DAY },
    ],
  },
  {
    prefix: "/api/vector",
    name: "vector",
    limits: [
      { max: 20, windowMs: MINUTE },
      { max: 400, windowMs: DAY },
    ],
  },
  {
    prefix: "/api/links",
    name: "links",
    limits: [
      { max: 8, windowMs: MINUTE },
      { max: 60, windowMs: DAY },
    ],
  },
  {
    prefix: "/api/drawings",
    method: "GET",
    name: "drawing-read",
    limits: [{ max: 120, windowMs: MINUTE }],
  },
  {
    prefix: "/api/drawings",
    method: "POST",
    name: "drawing-create",
    limits: [
      { max: 20, windowMs: MINUTE },
      { max: 200, windowMs: DAY },
    ],
    maxBody: MAX_DRAWING_REQUEST,
  },
  {
    prefix: "/api/drawings",
    name: "drawing-change",
    limits: [{ max: 60, windowMs: MINUTE }],
    maxBody: MAX_DRAWING_REQUEST,
  },
  {
    prefix: "/api/live",
    name: "live",
    limits: [{ max: 30, windowMs: MINUTE }],
  },
];
const UPLOAD: Limit = { max: 1500 * MB, windowMs: 60 * MINUTE };

function tooMany(resetIn: number) {
  const wait =
    resetIn < 90 ? `${resetIn} seconds` : `${Math.ceil(resetIn / 60)} minutes`;
  return new AppError(
    429,
    `That's a lot at once. Try again in ${wait}.`,
    "rate_limited",
  );
}

/** Runs before a body is read, so refused uploads cost nothing. */
export const gate = new Elysia({ name: "gate" }).onRequest(
  ({ request, server, set }) => {
    set.headers["x-content-type-options"] = "nosniff";
    set.headers["cache-control"] = "no-store";
    const path = new URL(request.url).pathname;
    if (!path.startsWith("/api/")) return;

    visitorService.assertOurPage(request);

    const visitor = clientKey(request, server);
    const rule = LIMITS.find(
      (r) =>
        path.startsWith(r.prefix) &&
        (r.method === undefined || r.method === request.method),
    );
    if (!rule) return;
    for (const limit of rule.limits) {
      const hit = rateLimitService.hit(
        `${rule.name}:${limit.windowMs}:${visitor}`,
        limit,
        1 / LIMIT_SCALE,
      );
      set.headers["ratelimit-remaining"] = String(Math.floor(hit.remaining));
      set.headers["ratelimit-reset"] = String(hit.resetIn);
      if (!hit.allowed) {
        set.headers["retry-after"] = String(hit.resetIn);
        throw tooMany(hit.resetIn);
      }
    }
    if (request.method === "GET") return;

    visitorService.assertToken(request);
    const size = Number(request.headers.get("content-length"));
    if (!Number.isFinite(size) || size <= 0)
      throw new AppError(400, "That upload didn't arrive in one piece");
    const most = rule.maxBody ?? MAX_REQUEST;
    // a form adds a little around the files
    if (size > (rule.maxBody ?? MAX_REQUEST + MB))
      throw new AppError(413, `Keep it under ${most / MB} MB in total`);
    const upload = rateLimitService.hit(
      `upload:${visitor}`,
      UPLOAD,
      size / LIMIT_SCALE,
    );
    if (!upload.allowed) {
      set.headers["retry-after"] = String(upload.resetIn);
      throw tooMany(upload.resetIn);
    }
  },
);
