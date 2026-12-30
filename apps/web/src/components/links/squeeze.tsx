import { drawQr } from "@/components/qr/draw/qr-svg";
import { plainStyle } from "@/components/qr/draw/style";
import { SvgView } from "@/components/qr/draw/svg-view";
import { Artboard } from "@/components/workbench/stage";

const LINES = [40, 110, 180, 250, 320, 390, 460, 530, 600];

/** A long address pressed into a short one, with its QR code once it exists. */
export function Squeeze({
  long,
  slug,
  shortUrl,
}: {
  long: string;
  slug: string;
  shortUrl: string | null;
}) {
  const code =
    shortUrl &&
    drawQr({
      text: shortUrl,
      type: "website",
      style: plainStyle,
      caption: "",
      picture: null,
      id: "short",
    });
  return (
    <div className="grid w-full max-w-2xl justify-items-center py-6">
      <p className="line-clamp-3 w-full rounded-control border bg-surface p-4 text-center font-mono text-[15px] leading-relaxed break-all text-muted">
        {long || "https://a-very-long.example/address?with=many&parts=in&it=…"}
      </p>
      <svg
        viewBox="0 0 640 90"
        className="w-full text-accent"
        fill="none"
        aria-hidden
      >
        {LINES.map((x, i) => {
          const end = 320 + (i - 4) * 7;
          return (
            <path
              key={x}
              d={`M${x} 0C${x} 55 ${end} 30 ${end} 90`}
              stroke="currentColor"
              strokeWidth="1.5"
              opacity={0.25 + 0.15 * (4 - Math.abs(i - 4))}
            />
          );
        })}
      </svg>
      <p className="frame rise max-w-full bg-surface px-6 py-4 font-display text-[clamp(1.3rem,6cqi,2.1rem)] font-semibold tracking-tight break-all">
        <i className="handle" />
        <i className="handle" />
        <i className="handle" />
        <i className="handle" />
        {shortUrl?.replace(/^https?:\/\//, "") ?? (
          <>
            n3y.in/
            <span className={slug ? "text-accent" : "text-muted/60"}>
              {slug || "short"}
            </span>
          </>
        )}
      </p>
      {code && (
        <Artboard className="mt-10 mb-8" label="Its QR code">
          <SvgView
            root={code.root}
            label={`QR code for ${shortUrl}`}
            className="block w-44"
          />
        </Artboard>
      )}
    </div>
  );
}
