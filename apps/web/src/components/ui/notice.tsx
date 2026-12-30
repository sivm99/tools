import { TriangleAlert } from "lucide-react";

import { Later } from "@/components/offline/later";
import { ApiError } from "@/lib/offline/request";

/** What went wrong and what to do about it. */
export const Notice = ({ error }: { error: Error | null }) =>
  error &&
  error.name !== "AbortError" && (
    <div
      role="alert"
      className="flex gap-2.5 rounded-control border border-danger/50 bg-danger/10 px-3 py-2.5 text-sm leading-snug"
    >
      <TriangleAlert
        className="mt-px size-4 shrink-0 text-danger"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        {error.message}
        {error instanceof ApiError && error.unsent && (
          <Later unsent={error.unsent} />
        )}
      </div>
    </div>
  );
