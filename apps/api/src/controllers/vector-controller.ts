import { engineService } from "$/lib/services/engine-service";
import { IMAGE_TYPES } from "$/lib/tools/common";
import { zTraceOptions } from "$/lib/tools/svg";
import { ok } from "$/lib/utils";
import { fileResponse } from "$/lib/utils/file-response";
import { checkFiles, parseField } from "$/lib/utils/uploads";
import Elysia, { t } from "elysia";

const ONE_IMAGE = { accept: IMAGE_TYPES, minFiles: 1, maxFiles: 1 };

export const vectorController = new Elysia({
  name: "vector_controller",
  prefix: "/vector",
})
  .post(
    "/trace",
    async ({ body }) => {
      await checkFiles([body.file], ONE_IMAGE);
      const { files, meta } = await engineService.run({
        op: "trace",
        files: [body.file],
        options: parseField(zTraceOptions, body.options),
      });
      return fileResponse(files[0]!, meta);
    },
    { body: t.Object({ file: t.File(), options: t.Optional(t.Any()) }) },
  )
  .post(
    "/qr-read",
    async ({ body }) => {
      await checkFiles([body.file], ONE_IMAGE);
      const { meta } = await engineService.run({
        op: "qr-read",
        files: [body.file],
      });
      return ok(
        meta as { codes: { text: string; corners: [number, number][] }[] },
      );
    },
    { body: t.Object({ file: t.File() }) },
  );
