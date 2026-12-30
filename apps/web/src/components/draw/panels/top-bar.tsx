import { Menu, PencilLine, Redo2, Undo2 } from "lucide-react";

import { Help } from "@/components/help/help";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { redo, setTitle, undo } from "../store/edit";
import { editCopy } from "../store/files";
import { useDraw } from "../store/state";
import { MainMenu } from "./main-menu";
import { People } from "./people";
import { Popover } from "./popover";
import { Share } from "./share";

function Title() {
  const title = useDraw((s) => s.file.drawing.title);
  const viewing = useDraw((s) => s.viewing);
  if (viewing)
    return (
      <div className="min-w-0 flex-1 px-1">
        <h1 className="truncate font-display leading-tight font-semibold">
          {title || "Untitled drawing"}
        </h1>
        <p className="text-xs text-muted">Shared with you, to look at</p>
      </div>
    );
  return (
    <>
      <h1 className="sr-only">
        Draw: a free online whiteboard and diagram maker
      </h1>
      <input
        aria-label="Name of this drawing"
        autoComplete="off"
        maxLength={60}
        placeholder="Untitled drawing"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="h-10 min-w-0 flex-1 rounded-control bg-transparent px-2 font-display text-base font-semibold outline-none placeholder:text-muted hover:bg-surface-2 focus:bg-surface-2"
      />
    </>
  );
}

function History() {
  const canUndo = useDraw((s) => s.past.length > 0);
  const canRedo = useDraw((s) => s.future.length > 0);
  return (
    <>
      <button
        type="button"
        aria-label="Undo"
        title="Undo"
        disabled={!canUndo}
        onClick={undo}
        className="draw-tool"
      >
        <Undo2 />
      </button>
      <button
        type="button"
        aria-label="Redo"
        title="Redo"
        disabled={!canRedo}
        onClick={redo}
        className="draw-tool"
      >
        <Redo2 />
      </button>
    </>
  );
}

/** The name of the drawing, and everything about it as a whole. */
export function TopBar({ roomy }: { roomy: boolean }) {
  const viewing = useDraw((s) => s.viewing);
  const box = "panel pointer-events-auto flex min-w-0 items-center p-1";
  const name = (
    <>
      <Popover label="Menu" trigger={<Menu />} boxClass="draw-menu w-80">
        <MainMenu />
      </Popover>
      <Title />
      {roomy && (
        <Help
          topic="/draw#title"
          label="Name of the drawing"
          className="mx-1.5"
        />
      )}
    </>
  );
  const actions = (
    <>
      {!viewing && <History />}
      <People />
      {viewing ? (
        <Button look="primary" className="min-h-10 px-3" onClick={editCopy}>
          <PencilLine /> Make a copy
        </Button>
      ) : (
        <Share />
      )}
    </>
  );
  return (
    <header
      data-float="top"
      className="pointer-events-none! absolute inset-x-0 top-0 flex items-start justify-between gap-3"
    >
      {roomy ? (
        <>
          <div className={cn(box, "w-80")}>{name}</div>
          <div className={box}>{actions}</div>
        </>
      ) : (
        <div className={cn(box, "w-full")}>
          {name}
          {actions}
        </div>
      )}
    </header>
  );
}
