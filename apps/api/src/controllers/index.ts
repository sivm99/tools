import { visitorService } from "$/lib/services/visitor-service";
import { ok } from "$/lib/utils";
import Elysia from "elysia";

import { drawingsController } from "./drawings-controller";
import { imageController } from "./image-controller";
import { linksController } from "./links-controller";
import { pdfController } from "./pdf-controller";
import { vectorController } from "./vector-controller";

export const mainController = new Elysia({
  name: "main_controller",
  prefix: "/api",
})
  .get("/session", ({ request, set }) => {
    const { token, cookie } = visitorService.issue(request);
    set.headers["set-cookie"] = cookie;
    return ok({ token });
  })
  .use(pdfController)
  .use(imageController)
  .use(vectorController)
  .use(linksController)
  .use(drawingsController);
