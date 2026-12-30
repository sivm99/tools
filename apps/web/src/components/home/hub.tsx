import { Link } from "@tanstack/react-router";
import { Search, Upload, X } from "lucide-react";

import { Keys } from "@/components/search/keys";
import { formatBytes, plural } from "@/lib/utils";

import { ACCEPT, place } from "./drop";
import {
  droppedFiles,
  forgetFiles,
  type Kind,
  offers,
  useHome,
} from "./home-store";

const FilePicker = () => (
  <label className="group flex min-h-14 cursor-pointer items-center gap-3 border-t border-dashed border-accent/50 px-4 text-[15px] transition-colors hover:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent">
    <input
      type="file"
      multiple
      accept={ACCEPT}
      className="sr-only"
      onChange={(e) => {
        void place([...(e.target.files ?? [])]);
        e.target.value = "";
      }}
    />
    <Upload
      className="size-5 shrink-0 text-accent transition-transform duration-300 ease-out-quint group-hover:-translate-y-0.5"
      aria-hidden
    />
    <span>
      <span className="font-medium">Choose a file</span>
      <span className="text-muted">
        <span className="pointer-coarse:hidden">, or drop one anywhere</span>
        <span className="hidden pointer-coarse:inline"> to see what fits</span>
      </span>
    </span>
  </label>
);

function Held({ dropped }: { dropped: Kind[] }) {
  const files = droppedFiles(dropped);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  return (
    <div className="flex min-h-14 items-center gap-3 border-t border-dashed border-accent/50 bg-accent-soft pr-1.5 pl-4">
      <p role="status" className="min-w-0 flex-1 text-[15px]">
        <span className="block truncate font-medium">
          {files.length === 1 ? files[0]?.name : plural(files.length, "file")}
        </span>
        <span className="block text-[13px] text-muted">
          {formatBytes(total)}. Now pick what to do with{" "}
          {files.length === 1 ? "it" : "them"}.
        </span>
      </p>
      <button
        type="button"
        onClick={forgetFiles}
        aria-label="Put the file away"
        className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-fg"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}

function Offers({ dropped }: { dropped: Kind[] }) {
  return (
    <ul
      aria-label="Tools that fit"
      className="grid gap-0.5 overscroll-contain border-t bg-surface p-1.5 md:absolute md:inset-x-[-1.5px] md:top-full md:z-20 md:max-h-[min(27rem,56dvh)] md:grid-cols-2 md:overflow-y-auto md:border md:border-accent md:shadow-panel"
    >
      {offers(dropped).map(({ path, name, does, icon: Icon, section }) => (
        <li key={path} data-section={section}>
          <Link
            to={path as "/"}
            onClick={() => useHome.setState({ dropped: [] })}
            className="flex min-h-14 items-center gap-3 rounded-control px-3 py-1.5 hover:bg-surface-2 focus-visible:bg-accent-soft focus-visible:outline-none"
          >
            <Icon className="size-5 shrink-0 text-accent" aria-hidden />
            <span className="min-w-0">
              <span className="block text-[15px] font-medium">{name}</span>
              <span className="line-clamp-2 text-[13px] leading-snug text-muted">
                {does}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Where every wire starts: say the job, or hand over the file. */
export function Hub() {
  const dropped = useHome((s) => s.dropped);
  return (
    <div data-hub="" className="hub frame z-10 bg-surface">
      <i className="handle" />
      <i className="handle" />
      <i className="handle" />
      <i className="handle" />
      <button
        type="button"
        {...{ commandfor: "command-menu", command: "show-modal" }}
        className="flex h-16 w-full items-center gap-3 px-4 text-left text-lg text-muted transition-colors hover:text-fg"
      >
        <Search className="size-5 shrink-0 text-accent" aria-hidden />
        <span className="flex-1">What do you need to do?</span>
        <Keys id="search" />
      </button>
      {dropped.length ? (
        <>
          <Held dropped={dropped} />
          <Offers dropped={dropped} />
        </>
      ) : (
        <FilePicker />
      )}
    </div>
  );
}
