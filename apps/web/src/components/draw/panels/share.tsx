import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Eye, Link2, Send, Users, X } from "lucide-react";
import { type ReactNode, useRef } from "react";

import { Help } from "@/components/help/help";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { closeOutside } from "@/lib/close-outside";

import { drawTogether } from "../live/start";
import { sendDrawing } from "../store/remote";
import { notify, type Saved, useDraw } from "../store/state";

/** The links of this drawing. Nothing leaves the browser before "Make the links" is pressed. */
export function Share() {
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useDraw((s) => s.file.key);
  return (
    <>
      <Button
        look="primary"
        className="ml-1 min-h-10 px-3 max-sm:w-10 max-sm:px-0"
        aria-label="Share"
        onClick={() => dialog.current?.showModal()}
      >
        <Link2 /> <span className="max-sm:hidden">Share</span>
      </Button>
      <dialog
        ref={(el) => {
          dialog.current = el;
          return closeOutside(el);
        }}
        closedby="any"
        aria-label="Share this drawing"
        className="panel m-auto w-[min(27rem,calc(100vw-1.5rem))] bg-surface p-0 text-fg backdrop:bg-bg/70 backdrop:backdrop-blur-sm open:rise"
      >
        <div className="grid gap-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-lg font-semibold">
              Share this drawing
              <Help topic="/draw#share" label="Sharing a drawing" />
            </h2>
            <button
              type="button"
              aria-label="Close"
              className="draw-tool -mr-2"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <ShareBody key={file} />
        </div>
      </dialog>
    </>
  );
}

function ShareBody() {
  const saved = useDraw((s) => s.file.saved);
  const isStale = useDraw(({ file }) => file.changed && !file.saved?.live);
  const make = useMutation({ mutationFn: sendDrawing, networkMode: "always" });
  return (
    <>
      {saved && !isStale ? (
        <Links saved={saved} />
      ) : (
        <>
          <p className="text-muted">
            {saved
              ? "You changed this drawing after sharing it. Update the link to show the new version."
              : "You get two links: one to draw together, live, and one only to look at."}
          </p>
          <Button
            look="primary"
            disabled={make.isPending}
            onClick={() => make.mutate()}
          >
            <Link2 />
            {make.isPending
              ? "One moment…"
              : saved
                ? "Update the link"
                : "Make the links"}
          </Button>
          <Notice error={make.error} />
        </>
      )}
      <p className="text-[13px] leading-snug text-muted">
        Sharing stores the drawing on our server. It is removed when nobody has
        opened it for a year. Anyone with the link sees everything in it,
        including emails and phone numbers.
      </p>
    </>
  );
}

function Links({ saved }: { saved: Saved }) {
  const page = `${location.origin}/draw#${saved.id}`;
  const together = () => {
    if (!useDraw.getState().file.saved?.live) drawTogether(saved);
  };
  return (
    <>
      <LinkCard
        icon={<Users />}
        title="Draw together"
        note="Everyone with this link can change it, and you see each other live."
        link={`${page}.${saved.editKey}`}
        onUse={together}
      />
      <LinkCard
        icon={<Eye />}
        title="Only to look at"
        note="They see the drawing and can make a copy of their own."
        link={page}
      />
    </>
  );
}

function LinkCard({
  icon,
  title,
  note,
  link,
  onUse,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  link: string;
  onUse?: () => void;
}) {
  const name = useDraw((s) => s.file.drawing.title) || "My drawing";
  const copy = useMutation({
    networkMode: "always",
    mutationFn: async () => {
      const copied = navigator.clipboard.writeText(link);
      onUse?.();
      await copied;
    },
    onError: () =>
      notify("Couldn't copy. Select the link and copy it yourself."),
  });
  const send = async () => {
    onUse?.();
    // closing the share sheet without choosing is fine
    await navigator.share({ title: name, url: link }).catch(() => null);
  };
  return (
    <section className="grid gap-2 rounded-control border p-3">
      <h3 className="flex items-center gap-2 font-medium [&_svg]:size-[18px] [&_svg]:text-accent">
        {icon} {title}
      </h3>
      <p className="-mt-1 text-sm text-muted">{note}</p>
      <input
        readOnly
        aria-label={`Link: ${title}`}
        value={link}
        onFocus={(e) => e.target.select()}
        className="control font-mono text-muted"
      />
      <div className="flex gap-2 *:flex-1">
        <Button
          look={onUse ? "primary" : "plain"}
          onClick={() => copy.mutate()}
        >
          {copy.isSuccess ? <Check /> : <Copy />}
          {copy.isSuccess ? "Copied" : "Copy link"}
        </Button>
        {"share" in navigator && (
          <Button onClick={() => void send()}>
            <Send /> Send
          </Button>
        )}
      </div>
    </section>
  );
}
