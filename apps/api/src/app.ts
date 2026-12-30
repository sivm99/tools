import Elysia from "elysia";

import { mainController } from "./controllers";
import { errorHandler } from "./lib/errors";
import { MAX_REQUEST, MB } from "./lib/tools/common";
import { gate, MAX_DRAWING_REQUEST } from "./pre-processor";

export const app = new Elysia({
  name: "main_app",
  websocket: {
    maxPayloadLength: MAX_DRAWING_REQUEST,
    // Bun pings a quiet browser before this limit: it keeps nginx from closing the room, and someone
    // whose network died is gone from it soon.
    idleTimeout: 16,
    perMessageDeflate: true,
    // Dropping a message would leave that browser with a different drawing; it comes back for a new one.
    backpressureLimit: 8 * MB,
    closeOnBackpressureLimit: true,
  },
  serve: { maxRequestBodySize: MAX_REQUEST + MB, idleTimeout: 120 },
})
  .use(errorHandler)
  .use(gate)
  .use(mainController)
  .get("/health", () => ({ status: "ok" }));

export type Server = typeof app;
