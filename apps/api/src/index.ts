import { app } from "./app";
import { IS_PROD, PORT } from "./env";
import { closeDrawings } from "./lib/draw-server";
import { engineService } from "./lib/services/engine-service";

await engineService.start();
app.listen({ port: PORT, hostname: IS_PROD ? "127.0.0.1" : "localhost" });
for (const signal of ["SIGTERM", "SIGINT"] as const)
  process.on(signal, () => {
    void app.server?.stop();
    closeDrawings();
    process.exit(0);
  });
console.info(`Tools API on ${app.server?.url}`);
