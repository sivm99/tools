import { useQuery } from "@tanstack/react-query";
import { LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PdfPreviewError } from "@/lib/pdf-preview";
import { cn } from "@/lib/utils";
import { type FileItem, useFiles } from "@/stores/files-store";

import { pdfInfoQuery } from "./pdf-query";

/** Asks for a locked file's password, right where its page would be. */
export function LockedPrompt({
  item,
  isSmall = false,
}: {
  item: FileItem;
  isSmall?: boolean;
}) {
  const { error, isFetching } = useQuery(pdfInfoQuery(item));
  const isWrong =
    error instanceof PdfPreviewError && error.code === "wrong_password";
  const note = `${item.id}-note`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const password = new FormData(e.currentTarget).get("password");
        if (typeof password === "string" && password)
          useFiles.getState().setPassword("pdf", item.id, password);
      }}
      className={cn(
        "grid w-full justify-items-center gap-2 text-center",
        !isSmall && "rise m-auto max-w-sm gap-4 py-12",
      )}
    >
      <LockKeyhole
        className={cn("text-accent", isSmall ? "size-6" : "size-11")}
        strokeWidth={1.6}
        aria-hidden
      />
      {!isSmall && (
        <h2 className="font-display text-2xl font-semibold tracking-tight wrap-anywhere">
          {item.file.name} is locked
        </h2>
      )}
      <div
        className={cn("grid w-full gap-2", !isSmall && "grid-cols-[1fr_auto]")}
      >
        <input
          type="password"
          name="password"
          required
          autoComplete="off"
          aria-label={`Password for ${item.file.name}`}
          aria-invalid={isWrong}
          aria-describedby={note}
          placeholder="Password"
          className="control"
        />
        <Button look="primary" type="submit" disabled={isFetching}>
          {isFetching ? "Trying…" : "Open"}
        </Button>
      </div>
      <p
        id={note}
        role={isWrong ? "alert" : undefined}
        className={cn("text-[13px]", isWrong ? "text-danger" : "text-muted")}
      >
        {isWrong
          ? "That password doesn't open it. Try again."
          : isSmall
            ? "Never saved."
            : "The password is used once to open the file. It isn't saved, and it isn't put in the link."}
      </p>
    </form>
  );
}
