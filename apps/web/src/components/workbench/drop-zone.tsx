import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { formatBytes, plural } from "@/lib/utils";
import { type Pool, useFiles } from "@/stores/files-store";

const MAX_FILE = 50 * 1024 * 1024;

export type Intake = {
  pool: Pool;
  /** For the file dialog and to check drops: `application/pdf`, `image/*`, `.svg`. */
  accept: string;
  max: number;
  /** "a PDF", "pictures": finishes "Drop … here". */
  what: string;
  /** Turns a file into one the tools can read, such as HEIC to PNG. */
  prepare?: (file: File) => Promise<File>;
};

const matches = (file: File, accept: string) =>
  accept.split(",").some((rule) => {
    const want = rule.trim();
    if (want.startsWith(".")) return file.name.toLowerCase().endsWith(want);
    return want.endsWith("/*")
      ? file.type.startsWith(want.slice(0, -1))
      : file.type === want;
  });

export async function takeFiles(list: Iterable<File>, intake: Intake) {
  const files = [...list];
  const fitting = files.filter((f) => matches(f, intake.accept));
  const good = fitting.filter((f) => f.size > 0 && f.size <= MAX_FILE);
  if (fitting.length < files.length)
    toast.error(
      `${plural(files.length - fitting.length, "file")} skipped: this tool takes ${intake.what}`,
    );
  if (good.length < fitting.length)
    toast.error(`Files must be under ${formatBytes(MAX_FILE)}`);
  const room =
    intake.max === 1 ? 1 : intake.max - useFiles.getState()[intake.pool].length;
  if (good.length > room && intake.max > 1)
    toast.error(`At most ${intake.max} files at once`);
  const ready = await Promise.all(
    good.slice(0, room).map((file) =>
      (intake.prepare?.(file) ?? Promise.resolve(file)).catch(() => {
        toast.error(`${file.name} can't be opened in this browser`);
        return null;
      }),
    ),
  );
  const added = ready.filter((f) => f !== null);
  if (added.length) useFiles.getState().add(intake.pool, added, intake.max);
}

/** Files dropped or pasted anywhere on the page count. */
function listen(intake: Intake) {
  return (area: HTMLElement | null) => {
    if (!area) return;
    const stop = new AbortController();
    const { signal } = stop;
    let depth = 0;
    const show = (on: boolean) => {
      area.dataset.over = String(on);
    };
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    window.addEventListener(
      "dragenter",
      (e) => hasFiles(e) && show(++depth > 0),
      { signal },
    );
    window.addEventListener(
      "dragleave",
      (e) => hasFiles(e) && show(--depth > 0),
      { signal },
    );
    window.addEventListener(
      "dragover",
      (e) => hasFiles(e) && e.preventDefault(),
      { signal },
    );
    window.addEventListener(
      "drop",
      (e) => {
        depth = 0;
        show(false);
        if (!e.dataTransfer?.files.length) return;
        e.preventDefault();
        void takeFiles(e.dataTransfer.files, intake);
      },
      { signal },
    );
    window.addEventListener(
      "paste",
      (e) =>
        e.clipboardData?.files.length &&
        void takeFiles(e.clipboardData.files, intake),
      { signal },
    );
    return () => stop.abort();
  };
}

const Picker = ({ intake }: { intake: Intake }) => (
  <input
    type="file"
    data-shortcut="open"
    accept={intake.accept}
    multiple={intake.max > 1}
    className="sr-only"
    onChange={(e) => {
      void takeFiles(e.target.files ?? [], intake);
      e.target.value = "";
    }}
  />
);

/** Shows the empty sheet until there are files, then `children`. Wrap every tool that takes files in it. */
export function DropZone({
  intake,
  children,
}: {
  intake: Intake;
  children: ReactNode;
}) {
  const empty = useFiles((s) => s[intake.pool].length === 0);
  return (
    <div
      ref={listen(intake)}
      key={intake.pool + intake.accept}
      className="group/drop relative flex flex-1 flex-col"
    >
      {empty ? <EmptySheet intake={intake} /> : children}
      {!empty && (
        <div className="pointer-events-none absolute inset-0 z-20 hidden place-items-center rounded-panel border-2 border-dashed border-accent bg-bg/80 font-display text-xl font-semibold group-data-[over=true]/drop:grid">
          Drop to add
        </div>
      )}
    </div>
  );
}

const EmptySheet = ({ intake }: { intake: Intake }) => (
  <label className="group relative grid min-h-[52dvh] flex-1 cursor-pointer place-items-center rounded-panel text-center has-focus-visible:outline-2 has-focus-visible:outline-accent">
    <Picker intake={intake} />
    <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
      <rect
        width="100%"
        height="100%"
        rx="18"
        fill="var(--accent)"
        className="opacity-0 transition-opacity group-hover:opacity-5 group-data-[over=true]/drop:opacity-15"
      />
      <rect
        width="100%"
        height="100%"
        rx="18"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeDasharray="7 5"
        className="opacity-60 group-hover:ants group-data-[over=true]/drop:ants"
      />
    </svg>
    <span className="rise relative grid justify-items-center gap-4 p-6">
      <span className="grid size-16 place-items-center rounded-2xl bg-accent text-accent-ink transition-transform duration-300 ease-out-quint group-hover:scale-110 group-hover:rotate-90">
        <Plus className="size-8" strokeWidth={2.4} aria-hidden />
      </span>
      <span>
        <span className="block font-display text-2xl font-semibold tracking-tight">
          Drop {intake.what} here
        </span>
        <span className="mt-1.5 block text-[15px] text-muted">
          or tap to choose. Up to {formatBytes(MAX_FILE)}
          {intake.max > 1 && ` each, ${intake.max} at once`}.
        </span>
      </span>
    </span>
  </label>
);

/** A small "add more" button for toolbars. */
export const AddFiles = ({
  intake,
  children,
}: {
  intake: Intake;
  children: ReactNode;
}) => (
  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border bg-surface px-3.5 text-sm font-medium hover:border-accent has-focus-visible:outline-2 has-focus-visible:outline-accent">
    <Picker intake={intake} />
    <Plus className="size-4 text-accent" aria-hidden />
    {children}
  </label>
);
