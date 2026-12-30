import { type Drawing, DRAWING_LIMITS, zDrawing } from "$/lib/draw";
import { rooms, shelf } from "$/lib/draw-server";
import { sizeOf } from "$/lib/draw-server/room";
import { AppError } from "$/lib/errors";
import { ok } from "$/lib/utils";
import { clientKey } from "$/lib/utils/client-ip";
import Elysia, { t } from "elysia";
import { z } from "zod";

const zKey = z.object({ "x-edit-key": z.string().min(1).max(100) });

function assertFits(drawing: Drawing) {
  if (sizeOf(drawing) > DRAWING_LIMITS.bytes)
    throw new AppError(
      413,
      "This drawing is too big to share. Remove some of it and try again.",
    );
}

export const drawingsController = new Elysia({ name: "drawings_controller" })
  .post(
    "/drawings",
    ({ body }) => {
      assertFits(body);
      return ok(shelf.create(body));
    },
    { body: zDrawing },
  )
  .get("/drawings/:id", ({ params: { id } }) => {
    // people in a live room are ahead of what is stored
    const live = rooms.doc(id);
    const drawing = live
      ? { id, doc: live, updatedAt: Date.now() }
      : shelf.get(id);
    if (!drawing) throw new AppError(404, "There's no drawing with this link");
    return ok(drawing);
  })
  .put(
    "/drawings/:id",
    ({ params: { id }, body, headers }) => {
      if (!shelf.mayEdit(id, headers["x-edit-key"]))
        throw new AppError(403, "This link is only for looking", "wrong_key");
      assertFits(body);
      if (!rooms.replace(id, body)) shelf.write(id, body);
      return ok({ id });
    },
    { body: zDrawing, headers: zKey },
  )
  .ws("/live/drawings/:id", {
    // a text body keeps Elysia from reading the JSON before its size is counted
    body: t.String(),
    parse: (_, message) => (typeof message === "string" ? message : ""),
    open: (ws) => {
      const { request, params } = ws.data;
      const visitor = clientKey(request, {
        requestIP: () => ({ address: ws.remoteAddress }),
      });
      rooms.open(ws.id, params.id, visitor, ws.raw);
    },
    message: (ws, message) => rooms.message(ws.id, message),
    close: (ws) => rooms.close(ws.id),
  });
