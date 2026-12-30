import { useSelector } from "@tanstack/react-form";
import { CircleCheck } from "lucide-react";

import { lookAtLink } from "@/components/qr/read/look-at-link";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { plural } from "@/lib/utils";

import { Anatomy } from "./anatomy";
import { type Cleaned, cleanLink } from "./clean-link";
import { EmptyAddress } from "./empty-address";
import { LinkResult } from "./link-result";
import { zClean } from "./schemas";

function Summary({ cleaned }: { cleaned: Cleaned }) {
  const { url, removed, unwrapped, saved } = cleaned;
  const touched = removed > 0 || unwrapped.length > 0;
  const warnings = lookAtLink(url)?.warnings ?? [];
  return (
    <div className="grid gap-3" aria-live="polite">
      <p className="flex items-center gap-2 font-display text-lg font-semibold">
        <CircleCheck className="size-5 text-accent" aria-hidden />
        {touched
          ? removed
            ? `${plural(removed, "tracker")} removed`
            : "Detour removed"
          : "Already clean"}
      </p>
      <p className="max-h-48 overflow-y-auto rounded-control border bg-bg p-3 font-mono text-sm leading-relaxed break-all">
        {url}
      </p>
      {saved > 0 && (
        <p className="text-sm text-muted">
          {plural(saved, "character")} shorter, same page.
        </p>
      )}
      {unwrapped.length > 0 && (
        <p className="text-sm leading-snug text-muted">
          It went through{" "}
          <b className="font-medium text-fg">{unwrapped.join(", then ")}</b>{" "}
          first, which notes who clicks. This goes straight there.
        </p>
      )}
      {warnings.map((warning) => (
        <p key={warning} className="text-sm leading-snug text-muted">
          {warning}
        </p>
      ))}
    </div>
  );
}

export function LinkCleaner() {
  const form = useToolForm(zClean);
  const typed = useSelector(form.store, (s) => s.values.url);
  const cleaned = cleanLink(typed);
  return (
    <Workbench
      settings={
        cleaned ? (
          <Summary cleaned={cleaned} />
        ) : (
          <p className="text-[15px] leading-relaxed text-muted">
            Shared links often carry IDs that tell companies who sent them and
            who clicked. The page opens just as well without them.
          </p>
        )
      }
      action={<LinkResult url={cleaned?.url ?? null} />}
    >
      <form.AppField name="url">
        {(f) => (
          <f.TextareaField
            className="px-1"
            label="Link to clean"
            rows={1}
            maxLength={4000}
            mono
            autoCapitalize="none"
            spellCheck={false}
            inputMode="url"
            placeholder="Paste a link, or a whole message with one"
            hint={
              typed.trim() && !cleaned
                ? "There is no link in that."
                : "It is cleaned on your device. Nothing is opened."
            }
          />
        )}
      </form.AppField>
      <Stage>
        {cleaned ? (
          <Anatomy
            title={
              cleaned.unwrapped.length ? "The link inside" : "What you pasted"
            }
            parts={cleaned.parts}
          />
        ) : (
          <EmptyAddress>
            Every piece of the link will be laid out here, trackers marked.
          </EmptyAddress>
        )}
      </Stage>
    </Workbench>
  );
}
