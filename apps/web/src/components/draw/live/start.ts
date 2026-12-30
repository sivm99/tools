import { cameraSeen } from "../canvas/camera";
import { hold, useHand } from "../canvas/hand";
import { adopt } from "../store/edit";
import {
  enterRoom,
  flush,
  keepSoon,
  knownCopy,
  leaveRoom,
  openFromAddress,
  openRoom,
  settleFile,
} from "../store/files";
import { drawingNow, notify, type Saved, useDraw } from "../store/state";
import { hostRoom, startLive, syncRoom } from "./connection";
import { sendSoon } from "./edits";

/** Opens what the address says and keeps the connection in step with it, until the page is left. */
export function startDrawing() {
  const stopLive = startLive({
    room: () => {
      const { file, viewing, status } = useDraw.getState();
      const { saved } = file;
      return saved?.live && !viewing && status !== "failed"
        ? { id: saved.id, key: saved.editKey }
        : null;
    },
    doc: drawingNow,
    base: knownCopy,
    agreed: keepSoon,
    adopt,
    enter: enterRoom,
    leave: () => leaveRoom(false),
    notify,
    spot: () => {
      const { selected, picked } = useDraw.getState();
      return { selected: selected ?? picked[0] ?? "", carry: hold() };
    },
    camera: cameraSeen,
  });
  const stopDraw = useDraw.subscribe((s, prev) => {
    if (
      s.file.saved !== prev.file.saved ||
      s.viewing !== prev.viewing ||
      s.status !== prev.status
    )
      syncRoom();
    sendSoon();
  });
  const stopHand = useHand.subscribe(sendSoon);
  const stop = new AbortController();
  const { signal } = stop;
  const load = () => void openFromAddress();
  window.addEventListener("hashchange", load, { signal });
  window.addEventListener("pagehide", () => void flush(), { signal });
  document.addEventListener("visibilitychange", () => void flush(), { signal });
  load();
  return () => {
    settleFile();
    stop.abort();
    stopHand();
    stopDraw();
    stopLive();
  };
}

/** Opens the room for a drawing that was just put on the server. */
export const drawTogether = (link: Saved) =>
  hostRoom(drawingNow(), () => openRoom(link));
