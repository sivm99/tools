import { Link } from "@tanstack/react-router";
import { Link2, QrCode, Share2 } from "lucide-react";

import { Button, buttonClass } from "@/components/ui/button";

import { CopyButton } from "./copy-button";

const canShare = "share" in navigator;

const share = (url: string) =>
  // Closing the share sheet counts as an error.
  void navigator.share({ url }).catch(() => null);

/** The finished address and everything one does with it next. */
export const LinkResult = ({
  url,
  shorten = true,
}: {
  url: string | null;
  shorten?: boolean;
}) => (
  <>
    <CopyButton
      look="primary"
      className="w-full"
      text={url ?? ""}
      disabled={!url}
    >
      Copy link
    </CopyButton>
    {url && (
      <div className="flex gap-2">
        <Link
          to="/qr/create"
          search={{ type: "website", url }}
          className={buttonClass("plain", "flex-1 px-2")}
        >
          <QrCode aria-hidden />
          QR code
        </Link>
        {shorten && (
          <Link
            to="/links/shorten"
            search={{ url }}
            className={buttonClass("plain", "flex-1 px-2")}
          >
            <Link2 aria-hidden />
            Shorten
          </Link>
        )}
        {canShare && (
          <Button
            className="size-11 px-0"
            aria-label="Share"
            title="Share"
            onClick={() => share(url)}
          >
            <Share2 aria-hidden />
          </Button>
        )}
      </div>
    )}
  </>
);
