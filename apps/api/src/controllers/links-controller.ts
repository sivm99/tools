import { linkService } from "$/lib/services/link-service";
import { zLinkRequest } from "$/lib/tools/links";
import { ok } from "$/lib/utils";
import Elysia from "elysia";

export const linksController = new Elysia({
  name: "links_controller",
  prefix: "/links",
})
  .get("/status", () => ok({ ready: linkService.ready }))
  .post("/", async ({ body }) => ok(await linkService.shorten(body)), {
    body: zLinkRequest,
  });
