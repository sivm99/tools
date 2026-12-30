import { CloudOff, ListChecks } from "lucide-react";

import { isPending } from "@/lib/offline/job";
import { useJobs } from "@/lib/offline/jobs-store";
import { useOnline } from "@/lib/offline/online";
import { cn } from "@/lib/utils";

import { JobRow } from "./job-row";
import { TellMe } from "./later";

const SHELF = "jobs-shelf";

/**
 * Without a connection, or with jobs waiting or finished: a pill that opens the list. It sits in the
 * header on a phone, and hangs from the top edge above the page on a desktop.
 */
export default function StatusPill() {
  const online = useOnline();
  const saved = useJobs((s) => s.saved);
  const kept = useJobs((s) => s.kept);
  const jobs = [...saved, ...kept].toSorted((a, b) => b.created - a.created);
  if (online && !jobs.length) return null;

  const pending = jobs.filter(isPending).length;
  const isWorking = jobs.some(({ state }) => state === "working");
  const ready = jobs.length - pending;
  const label = [
    !online && "Offline",
    pending > 0 &&
      (online ? `${pending} ${isWorking ? "working" : "waiting"}` : pending),
    ready > 0 && `${ready} finished`,
  ]
    .filter(Boolean)
    .join(" · ");
  const Icon = online ? ListChecks : CloudOff;
  return (
    <>
      <button
        type="button"
        popoverTarget={SHELF}
        className="panel absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[6.75rem] z-40 flex min-h-11 max-w-[calc(100vw-15rem)] items-center gap-2 px-3 text-[13px] font-medium hover:border-accent md:fixed md:top-0 md:right-6 md:min-h-6 md:max-w-xs md:rounded-t-none md:border-t-0 md:text-xs"
      >
        <Icon
          className={cn(
            "size-4 shrink-0",
            online ? "text-accent" : "text-muted",
          )}
          aria-hidden
        />
        <span role="status" className="truncate">
          {label}
        </span>
      </button>
      <div
        id={SHELF}
        popover="auto"
        className="panel inset-x-3 top-[4.25rem] md:top-9 m-0 max-h-[70dvh] w-auto overflow-y-auto overscroll-contain bg-surface p-4 text-fg md:left-auto md:right-6 md:w-96"
      >
        {!online && (
          <p className="text-sm leading-snug text-muted">
            You're offline. Tools that work on your device still do; the others
            can wait for the connection.
          </p>
        )}
        {jobs.length > 0 && (
          <ul className={cn("grid gap-3", !online && "mt-4 border-t pt-4")}>
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} kept={kept.includes(job)} />
            ))}
          </ul>
        )}
        {pending > 0 && (
          <div className="mt-4 grid empty:hidden">
            <TellMe />
          </div>
        )}
      </div>
    </>
  );
}
