import {
  BookOpen,
  ClipboardPaste,
  Copy,
  FilePlus2,
  Keyboard,
  SquareDashedMousePointer,
} from "lucide-react";

import { Help } from "@/components/help/help";
import { openHelp } from "@/lib/help";
import { showOverlay } from "@/stores/search-store";
import { type Theme, useTheme } from "@/stores/theme-store";

import { copyPicked, hasPieces, pastePieces } from "../canvas/clipboard";
import { startNew } from "../store/files";
import { drawingNow, notify, pick, pickedIds, useDraw } from "../store/state";
import { Choice } from "./fields";
import { MyDrawings } from "./my-drawings";
import { closeAround } from "./popover";
import { SaveAs } from "./save-as";

/** For hands without a keyboard; ⌘C and ⌘V do the same. */
function EditRows() {
  const ids = pickedIds();
  return (
    <>
      {ids.length > 0 && (
        <button
          type="button"
          className="draw-row"
          onClick={() => {
            copyPicked();
            notify("Copied. Paste it from this menu, also in another drawing.");
          }}
        >
          <Copy /> <span className="flex-1">Copy</span>
        </button>
      )}
      {hasPieces() && (
        <button
          type="button"
          className="draw-row"
          onClick={() => pastePieces()}
        >
          <ClipboardPaste /> <span className="flex-1">Paste</span>
        </button>
      )}
      <button
        type="button"
        className="draw-row"
        onClick={() => {
          const { blocks, shapes } = drawingNow();
          pick([...blocks, ...shapes].map((x) => x.id));
        }}
      >
        <SquareDashedMousePointer />
        <span className="flex-1">Select everything</span>
      </button>
    </>
  );
}

export function MainMenu() {
  const viewing = useDraw((s) => s.viewing);
  const { theme, setTheme } = useTheme();
  return (
    <div className="grid gap-1">
      <button
        type="button"
        className="draw-row font-medium"
        onClick={(e) => {
          closeAround(e.currentTarget);
          startNew();
        }}
      >
        <FilePlus2 /> New drawing
      </button>
      <MyDrawings />
      <p className="px-2 pb-1 text-[13px] text-muted">
        Kept in this browser. Nobody else sees a drawing until you share it.{" "}
        <Help
          topic="/draw#mine"
          label="My drawings"
          className="align-text-bottom"
        />
      </p>
      <hr className="my-1" />
      <SaveAs />
      <hr className="my-1" />
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the rows are buttons; this only closes the menu after one of them */}
      <div onClick={(e) => closeAround(e.currentTarget)}>
        {!viewing && <EditRows />}
        <button
          type="button"
          className="draw-row"
          onClick={() => openHelp("/draw")}
        >
          <BookOpen /> Guide
        </button>
        <button
          type="button"
          className="draw-row draw-desktop"
          onClick={() => showOverlay("shortcuts")}
        >
          <Keyboard /> <span className="flex-1">Keyboard shortcuts</span>
          <kbd>?</kbd>
        </button>
      </div>
      <div className="px-2 pt-1 pb-1.5 md:hidden">
        <Choice<Theme>
          label="Theme"
          options={[
            { value: "system", label: "Phone's" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          value={theme}
          onChange={setTheme}
        />
      </div>
    </div>
  );
}
