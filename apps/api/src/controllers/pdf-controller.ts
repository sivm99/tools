import { AppError } from "$/lib/errors";
import { engineService } from "$/lib/services/engine-service";
import { isPdfTool, PDF_TOOLS } from "$/lib/tools/pdf";
import { fileResponse } from "$/lib/utils/file-response";
import { checkFiles, parseField, parseSecrets } from "$/lib/utils/uploads";
import Elysia, { t } from "elysia";

export const pdfController = new Elysia({
  name: "pdf_controller",
  prefix: "/pdf",
}).post(
  "/:tool",
  async ({ params: { tool }, body }) => {
    if (!isPdfTool(tool)) throw new AppError(404, "No such tool");
    const spec = PDF_TOOLS[tool];
    await checkFiles(body.files, spec);
    const { files, meta } = await engineService.run({
      op: tool,
      files: body.files,
      options: parseField(spec.options, body.options),
      secrets: parseSecrets(body.secrets),
    });
    return fileResponse(files[0]!, meta);
  },
  {
    body: t.Object({
      files: t.Files(),
      options: t.Optional(t.Any()),
      secrets: t.Optional(t.Any()),
    }),
  },
);
