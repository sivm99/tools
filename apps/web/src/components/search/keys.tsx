import {
  capsOf,
  isMac,
  shortcut,
  type ShortcutId,
} from "@/lib/shortcuts/registry";
import { cn } from "@/lib/utils";

/** The keys of a shortcut as small caps. CSS hides them wherever there is no mouse and keyboard. */
export function Keys({
  id,
  at = 0,
  className,
}: {
  id: ShortcutId;
  /** Which of its keys, when it has several. */
  at?: number;
  className?: string;
}) {
  const keys = shortcut(id).keys[at]!;
  const caps = capsOf(keys);
  const isTogether =
    isMac && !keys.includes(" ") && caps.every((cap) => cap.length === 1);
  return (
    <span aria-hidden className={cn("keys", className)}>
      {(isTogether ? [caps.join("")] : caps).map((cap) => (
        <kbd key={cap}>{cap}</kbd>
      ))}
    </span>
  );
}

/** A label beside a dock button, with its keys. The button carries the real name. */
export const Tip = ({ label, id }: { label: string; id?: ShortcutId }) => (
  <span aria-hidden className="tip">
    {label}
    {id && <Keys id={id} />}
  </span>
);
