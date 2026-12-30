import { cn, formatBytes } from "@/lib/utils";

export const ShrinkNote = ({
  label,
  before,
  after,
}: {
  label?: string;
  before: number;
  after: number;
}) => {
  const change = Math.round((1 - after / before) * 100);
  return (
    <p className="flex items-baseline justify-between gap-3 font-mono text-sm tabular-nums">
      <span className="text-muted">
        {label && `${label} `}
        {formatBytes(before)} → <b className="text-fg">{formatBytes(after)}</b>
      </span>
      <span className={cn(change > 0 ? "text-accent" : "text-muted")}>
        {change > 0 ? "−" : "+"}
        {Math.abs(change)}%
      </span>
    </p>
  );
};
