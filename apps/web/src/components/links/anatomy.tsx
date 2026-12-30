import { cn } from "@/lib/utils";

import type { Part, Tone } from "./parts";
import { wireUp } from "./wires";

const PIECE: Record<Tone, string> = {
  plain: "text-fg",
  added: "text-accent",
  removed: "text-danger line-through decoration-2",
};
const CARD: Record<Tone, string> = {
  plain: "",
  added: "border-accent",
  removed: "border-dashed border-danger/70",
};
const WIRE: Record<Tone, string> = {
  plain: "stroke-muted/50",
  added: "stroke-accent",
  removed: "stroke-danger/70 [stroke-dasharray:4_4]",
};

/** An address on top, and wired to it, a card for each of its pieces. */
export const Anatomy = ({ title, parts }: { title: string; parts: Part[] }) => (
  <div ref={wireUp} className="relative w-full max-w-4xl py-4">
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      {parts.map((part) => (
        <path
          key={part.id}
          data-wire={part.id}
          fill="none"
          strokeWidth="1.5"
          className={WIRE[part.tone]}
        />
      ))}
    </svg>
    <div data-line className="frame bg-surface p-4 sm:p-5">
      <i className="handle" />
      <i className="handle" />
      <i className="handle" />
      <i className="handle" />
      <span className="mb-2 block text-[13px] text-muted">{title}</span>
      <p className="font-mono text-[15px] leading-relaxed break-all">
        {parts.map((part) => (
          <span key={part.id} data-piece={part.id} className={PIECE[part.tone]}>
            {part.text}
          </span>
        ))}
      </p>
    </div>
    <ul className="relative mt-8 grid gap-3 pl-9 @min-[560px]:gap-x-4 @min-[560px]:mt-20 @min-[560px]:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] @min-[560px]:pl-0">
      {parts.map((part, i) => (
        <li
          key={part.id}
          data-card={part.id}
          className={cn(
            "rise min-w-0 rounded-control border bg-surface p-3",
            CARD[part.tone],
          )}
          style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
        >
          <span className="block font-mono text-xs break-all text-muted">
            {part.label}
          </span>
          <span
            className={cn(
              "mt-0.5 line-clamp-3 text-[15px] font-medium break-all",
              part.tone === "removed" && "line-through decoration-danger",
            )}
          >
            {part.value || "Empty"}
          </span>
          {part.note && (
            <span className="mt-1 block text-[13px] leading-snug text-muted">
              {part.note}
            </span>
          )}
        </li>
      ))}
    </ul>
  </div>
);
