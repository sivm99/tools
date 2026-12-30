import { type Config, optimize } from "svgo/browser";

import type {
  OptimizeOptions,
  OptimizeReply,
  OptimizeRequest,
} from "./optimize-query";

const configFor = (o: OptimizeOptions): Config => ({
  multipass: true,
  floatPrecision: o.precision,
  js2svg: { pretty: o.pretty, indent: 2 },
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          ...(o.ids ? {} : { cleanupIds: false as const }),
          ...(o.merge ? {} : { mergePaths: false as const }),
        },
      },
    },
    ...(o.viewBox ? [] : (["removeViewBox"] as const)),
    ...(o.scripts ? (["removeScripts"] as const) : []),
    ...(o.fluid ? (["removeDimensions"] as const) : []),
  ],
});

async function gzipSize(text: string) {
  const zipped = new Blob([text])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  return (await new Response(zipped).blob()).size;
}

const reply = (message: OptimizeReply) => postMessage(message);

addEventListener("message", async ({ data }: MessageEvent<OptimizeRequest>) => {
  const { id, text, options } = data;
  try {
    const { data: result } = optimize(text, configFor(options));
    const [before, after] = await Promise.all([
      gzipSize(text),
      gzipSize(result),
    ]);
    reply({ id, text: result, gzip: { before, after } });
  } catch {
    reply({
      id,
      error:
        "This SVG couldn't be cleaned. Open it in a design app and export it again.",
    });
  }
});
