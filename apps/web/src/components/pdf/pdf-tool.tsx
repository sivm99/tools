import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { Notice } from "@/components/ui/notice";
import { DropZone, type Intake } from "@/components/workbench/drop-zone";
import { RunButton } from "@/components/workbench/run-button";
import { Workbench } from "@/components/workbench/workbench";
import { useFiles } from "@/stores/files-store";

import { FileBar, pdfIntake } from "./file-bar";
import { LockedPrompt } from "./locked-prompt";
import { Paper, tileGrid } from "./page-thumb";
import type { PdfJob } from "./pdf-job";
import { useCurrentPdf } from "./pdf-query";
import { ResultCard } from "./result-card";

const oneFile = pdfIntake();

type FrameProps = {
  job: PdfJob;
  settings?: ReactNode;
  /** What the main button does: "Turn 3 pages". */
  run: string;
  /** Why it can't run yet, shown above the button. */
  blocked?: string | false;
  /** An extra word about the result. */
  note?: string;
  children: ReactNode;
};

/** The layout of a tool that takes files from `intake`; `children` lie on the canvas once there are some. */
export function ToolFrame({
  intake,
  job,
  settings,
  run,
  blocked,
  note,
  children,
}: FrameProps & { intake: Intake }) {
  const before = job.items.reduce((sum, { file }) => sum + file.size, 0);
  return (
    <Workbench
      settings={settings}
      action={
        job.result ? (
          <ResultCard
            result={job.result}
            before={before}
            tool={job.path}
            note={note}
          />
        ) : (
          <>
            <Notice error={job.error} />
            {blocked && job.items.length > 0 && (
              <p className="text-center text-[13px] text-muted">{blocked}</p>
            )}
            <RunButton
              path={job.path}
              busy={job.busy}
              disabled={!job.items.length || !!blocked}
              onClick={job.run}
            >
              {run}
            </RunButton>
          </>
        )
      }
    >
      <DropZone intake={intake}>{children}</DropZone>
    </Workbench>
  );
}

/** A tool for one PDF. Asks for the password first when the file is locked. */
export function PdfTool({
  showsBroken = false,
  children,
  ...frame
}: FrameProps & {
  /** The tool has its own way to show a file that can't be opened. */
  showsBroken?: boolean;
}) {
  const { item, error, isLocked, isPending } = useCurrentPdf();
  return (
    <ToolFrame
      {...frame}
      intake={oneFile}
      blocked={isLocked ? "Enter the file's password first." : frame.blocked}
    >
      <FileBar intake={oneFile} />
      {item && isLocked ? (
        <LockedPrompt key={item.id} item={item} />
      ) : (
        <>
          {error && !showsBroken && <NoPreview />}
          {isPending ? <Opening /> : children}
        </>
      )}
    </ToolFrame>
  );
}

const Opening = () => (
  <div role="status" aria-label="Opening the file" {...tileGrid(3, "py-2")}>
    {[0, 1, 2].map((i) => (
      <Paper key={i} className="aspect-[1/1.41] w-3/4 justify-self-center">
        <span className="absolute inset-0 animate-pulse bg-black/8" />
      </Paper>
    ))}
  </div>
);

const NoPreview = () => {
  const client = useQueryClient();
  const item = useFiles((s) => s.pdf[0]);
  return (
    <div className="m-auto max-w-sm py-12 text-center">
      <p className="font-display text-xl font-semibold">
        This PDF can't be shown here
      </p>
      <p className="mt-2 text-[15px] text-muted">
        It may be damaged. You can still run the tool, or try Repair PDF first.
      </p>
      <button
        type="button"
        className="mt-3 min-h-11 px-3 text-sm font-medium text-accent"
        onClick={() =>
          void client.resetQueries({ queryKey: ["pdf-info", item?.id] })
        }
      >
        Try again
      </button>
    </div>
  );
};
