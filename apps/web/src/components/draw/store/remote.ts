import { type Drawing, zDrawing } from "$/lib/draw";

import { getJson, postJson, putJson } from "@/lib/api";

import { linkMade } from "./files";
import { type Saved, useDraw } from "./state";

const path = (id: string) => `/drawings/${encodeURIComponent(id)}`;

export async function fetchDrawing(id: string) {
  const { doc } = await getJson<{ doc: unknown }>(path(id));
  return zDrawing.parse(doc);
}

/** Sends the drawing to its link, making the link the first time. */
export async function sendDrawing(): Promise<Saved> {
  const { key, drawing, saved, changed } = useDraw.getState().file;
  // in a room every change is there already
  if (saved && (saved.live || !changed)) return saved;
  const link = saved ?? (await postJson<Saved>("/drawings", drawing));
  if (saved)
    await putJson<Drawing>(path(saved.id), drawing, {
      "x-edit-key": saved.editKey,
    });
  const kept = { id: link.id, editKey: link.editKey };
  await linkMade(key, drawing, kept);
  return kept;
}
