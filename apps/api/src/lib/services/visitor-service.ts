import { ALLOWED_ORIGINS, APP_SECRET, IS_PROD } from "$/env";
import { AppError } from "$/lib/errors";

const COOKIE = IS_PROD ? "__Host-tools" : "tools";
export const TOKEN_HEADER = "x-tools-token";
export const TOKEN_TTL_MS = 2 * 60 * 60_000;

/**
 * Keeps the API for our own pages: the request must come from an allowed origin and carry a token
 * that belongs to the visitor's cookie. Other sites can't get either; a script that acts like a
 * browser can, and is held by the rate limits.
 */
class VisitorService {
  issue(request: Request) {
    const id = this.#cookie(request) ?? Bun.randomUUIDv7("base64url");
    return {
      token: Bun.CSRF.generate(this.#secret(id), { expiresIn: TOKEN_TTL_MS }),
      cookie: new Bun.Cookie(COOKIE, id, {
        path: "/",
        httpOnly: true,
        secure: IS_PROD,
        sameSite: "strict",
        maxAge: 30 * 24 * 3600,
      }).toString(),
    };
  }

  assertOurPage(request: Request) {
    const site = request.headers.get("sec-fetch-site");
    const origin = request.headers.get("origin");
    // Browsers disagree on sec-fetch-site for a WebSocket, but every one of them sends the origin.
    if (request.headers.get("upgrade")?.toLowerCase() === "websocket") {
      if (origin && ALLOWED_ORIGINS.includes(origin)) return;
      throw new AppError(403, "This API only works from the Tools website");
    }
    const sameSite = !site || site === "same-origin";
    const known = origin
      ? ALLOWED_ORIGINS.includes(origin)
      : request.method === "GET" && site === "same-origin";
    if (!sameSite || !known)
      throw new AppError(403, "This API only works from the Tools website");
  }

  assertToken(request: Request) {
    const id = this.#cookie(request);
    const token = request.headers.get(TOKEN_HEADER);
    if (
      !id ||
      !token ||
      !Bun.CSRF.verify(token, {
        secret: this.#secret(id),
        maxAge: TOKEN_TTL_MS,
      })
    )
      throw new AppError(403, "Reload the page and try again", "stale_token");
  }

  #secret(id: string) {
    return `${APP_SECRET}:${id}`;
  }

  #cookie(request: Request) {
    return new Bun.CookieMap(request.headers.get("cookie") ?? "").get(COOKIE);
  }
}

export const visitorService = new VisitorService();
