import { beforeAll, describe, expect, test } from "bun:test";

import { app } from "./app";
import { limitKey } from "./lib/utils/client-ip";

const ORIGIN = "http://localhost:3310";
const URL_BASE = "http://localhost:4310";
let ip = 0;
let auth: Record<string, string> = {};

const call = (path: string, init: RequestInit = {}) =>
  app.handle(new Request(`${URL_BASE}${path}`, init));

/** `app.handle` has no socket, so the length header is set by hand. */
async function post(path: string, body: FormData, headers = auth) {
  const encoded = new Response(body);
  const bytes = await encoded.bytes();
  return call(path, {
    method: "POST",
    body: bytes,
    headers: {
      "content-type": encoded.headers.get("content-type")!,
      "content-length": String(bytes.length),
      ...headers,
    },
  });
}

async function login() {
  const headers = {
    origin: ORIGIN,
    "sec-fetch-site": "same-origin",
    "x-real-ip": `10.0.0.${++ip}`,
  };
  const res = await call("/api/session", { headers });
  const { data } = (await res.json()) as { data: { token: string } };
  return {
    ...headers,
    cookie: res.headers.get("set-cookie")!.split(";")[0]!,
    "x-tools-token": data.token,
  };
}

const picture = async (width = 400, height = 300) => {
  const seed = new Uint8Array(width * height * 3 + 54);
  crypto.getRandomValues(seed.subarray(54, 54 + 60_000));
  const view = new DataView(seed.buffer);
  seed.set([0x42, 0x4d]);
  view.setUint32(2, seed.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  return new File([await new Bun.Image(seed).png().blob()], "photo.png");
};

const imageForm = async (options: object, file?: File) => {
  const form = new FormData();
  form.set("file", file ?? (await picture()));
  form.set("options", JSON.stringify(options));
  return form;
};
const metaOf = (res: Response) =>
  JSON.parse(decodeURIComponent(res.headers.get("x-tools-meta")!));

beforeAll(async () => {
  auth = await login();
});

describe("who may call", () => {
  test("other sites and bare clients are refused", async () => {
    expect((await call("/api/session")).status).toBe(403);
    const evil = {
      origin: "https://evil.example",
      "sec-fetch-site": "cross-site",
    };
    expect((await call("/api/session", { headers: evil })).status).toBe(403);
    const forged = { origin: ORIGIN, "sec-fetch-site": "same-site" };
    expect((await call("/api/session", { headers: forged })).status).toBe(403);
  });

  test("a token only works with its own cookie", async () => {
    const other = await login();
    const mixed = { ...auth, cookie: other.cookie };
    const res = await post("/api/image/process", await imageForm({}), mixed);
    expect(res.status).toBe(403);
    expect(((await res.json()) as { code: string }).code).toBe("stale_token");
  });

  test("the health check stays open", async () => {
    expect((await call("/health")).status).toBe(200);
  });
});

describe("limits", () => {
  test("too many requests get a 429 with retry-after", async () => {
    const visitor = await login();
    let last = new Response();
    for (let i = 0; i < 9; i++)
      last = await call("/api/links", { method: "POST", headers: visitor });
    expect(last.status).toBe(429);
    expect(Number(last.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  test("oversized uploads are refused before they are read", async () => {
    const res = await post("/api/image/process", await imageForm({}), {
      ...auth,
      "content-length": String(900 * 1024 * 1024),
    });
    expect(res.status).toBe(413);
  });

  test("an IPv6 /64 counts as one visitor", () => {
    expect(limitKey("2401:4900:1c2b:9::1")).toBe(
      limitKey("2401:4900:1c2b:9:a:b:c:d"),
    );
    expect(limitKey("2401:4900:1c2b:9::1")).not.toBe(
      limitKey("2401:4900:1c2b:a::1"),
    );
    expect(limitKey("::ffff:1.2.3.4")).toBe("1.2.3.4");
  });
});

describe("images", () => {
  test("resizes and converts", async () => {
    const res = await post(
      "/api/image/process",
      await imageForm({ format: "webp", width: 200 }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(metaOf(res)).toMatchObject({
      width: 200,
      height: 150,
      format: "webp",
    });
    expect(await new Bun.Image(await res.bytes()).metadata()).toEqual({
      width: 200,
      height: 150,
      format: "webp",
    });
  });

  test("turning swaps the sides before resizing", async () => {
    const res = await post(
      "/api/image/process",
      await imageForm({ rotate: 90, height: 200 }),
    );
    expect(metaOf(res)).toMatchObject({ width: 150, height: 200 });
  });

  test("hits a size target", async () => {
    const res = await post(
      "/api/image/process",
      await imageForm({ format: "jpeg", targetKb: 12 }),
    );
    const bytes = await res.bytes();
    expect(bytes.length).toBeLessThanOrEqual(12 * 1024);
    expect(metaOf(res).missedTarget).toBe(false);
  });

  test("refuses files that only look like images", async () => {
    const fake = new File(["<svg/>"], "x.png", { type: "image/png" });
    const res = await post("/api/image/process", await imageForm({}, fake));
    expect(res.status).toBe(415);
  });

  test("refuses bad options", async () => {
    const res = await post(
      "/api/image/process",
      await imageForm({ quality: 900 }),
    );
    expect(res.status).toBe(422);
  });

  test("makes a placeholder", async () => {
    const form = new FormData();
    form.set("file", await picture());
    const res = await post("/api/image/placeholder", form);
    const { data } = (await res.json()) as { data: { dataUrl: string } };
    expect(data.dataUrl).toStartWith("data:image/png;base64,");
  });
});
