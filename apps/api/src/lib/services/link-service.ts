import { N3Y } from "$/env";
import { AppError } from "$/lib/errors";
import type { LinkRequest, ShortLink } from "$/lib/tools/links";

/** The only file that knows how n3y.in talks. */
class LinkService {
  get ready() {
    return !!(N3Y.url && N3Y.key);
  }

  async shorten(_request: LinkRequest): Promise<ShortLink> {
    throw new AppError(
      503,
      "The link shortener isn't connected yet",
      "not_ready",
    );
  }
}

export const linkService = new LinkService();
