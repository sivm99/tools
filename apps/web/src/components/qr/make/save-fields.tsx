import type { QrForm } from "./form";
import type { Qr } from "./use-qr";
import { printWidth } from "./verdict";

const centimetres = (mm: number) =>
  mm < 100 ? `${mm} mm` : `${Number((mm / 10).toFixed(1))} cm`;
const distance = (cm: number) => (cm < 100 ? `${cm} cm` : `${cm / 100} m`);

export function SaveFields({ form, qr }: { form: QrForm; qr: Qr }) {
  const { values, drawing } = qr;
  const width =
    drawing &&
    printWidth(
      { size: drawing.matrix.size, width: drawing.width },
      values.away,
    );
  return (
    <>
      <form.AppField name="format">
        {(f) => (
          <f.SegmentedField
            label="Save as"
            options={[
              { value: "png", label: "PNG" },
              { value: "svg", label: "SVG" },
              { value: "webp", label: "WebP" },
            ]}
          />
        )}
      </form.AppField>
      {values.format === "svg" ? (
        <p className="text-sm text-muted">
          SVG stays sharp at any size. Best for printing.
        </p>
      ) : (
        <form.AppField name="px">
          {(f) => (
            <f.SegmentedField
              label="Width in pixels"
              options={[
                { value: "512", label: "512" },
                { value: "1024", label: "1024" },
                { value: "2048", label: "2048" },
                { value: "4096", label: "4096" },
              ]}
            />
          )}
        </form.AppField>
      )}
      <form.AppField name="away">
        {(f) => (
          <f.SliderField
            label="Scanned from"
            min={10}
            max={1000}
            step={10}
            format={distance}
          />
        )}
      </form.AppField>
      {width && (
        <figure className="grid gap-2 rounded-control border bg-bg p-3">
          <svg viewBox="0 0 200 14" className="text-accent" aria-hidden>
            <path
              d="M1 1v12M199 1v12M1 7h198M7 3L1 7l6 4M193 3l6 4-6 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
          </svg>
          <figcaption className="text-center text-sm">
            Print it at least <b className="font-mono">{centimetres(width)}</b>{" "}
            wide
          </figcaption>
        </figure>
      )}
    </>
  );
}
