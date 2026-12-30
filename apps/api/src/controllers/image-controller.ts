import { imageService } from "$/lib/services/image-service";
import { IMAGE_ACCEPT, zImageOptions } from "$/lib/tools/image";
import { ok } from "$/lib/utils";
import { fileResponse } from "$/lib/utils/file-response";
import { checkFiles, parseField } from "$/lib/utils/uploads";
import Elysia, { t } from "elysia";

const ONE = { accept: IMAGE_ACCEPT, minFiles: 1, maxFiles: 1 };

export const imageController = new Elysia({
  name: "image_controller",
  prefix: "/image",
})
  .post(
    "/process",
    async ({ body }) => {
      await checkFiles([body.file], ONE);
      const { file, meta } = await imageService.process(
        body.file,
        parseField(zImageOptions, body.options),
      );
      return fileResponse(file, meta);
    },
    { body: t.Object({ file: t.File(), options: t.Optional(t.Any()) }) },
  )
  .post(
    "/placeholder",
    async ({ body }) => {
      await checkFiles([body.file], ONE);
      return ok(await imageService.placeholder(body.file));
    },
    { body: t.Object({ file: t.File() }) },
  );
