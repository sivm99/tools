import { Link } from "@tanstack/react-router";

import { Button, buttonClass } from "@/components/ui/button";
import { useOnline } from "@/lib/offline/online";

/** Instead of a page that couldn't be loaded or broke. */
export function RouteError() {
  const online = useOnline();
  return (
    <div className="grid min-h-[70dvh] place-items-center text-center">
      <div className="max-w-md">
        <h1 className="font-display text-3xl font-semibold">
          {online ? "This page didn't open" : "Not on this device yet"}
        </h1>
        <p className="mt-3 text-muted">
          {online
            ? "Load it again. If you have files open here, they need to be added again."
            : "This tool needs a connection the first time. After that it opens offline too."}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button look="primary" onClick={() => window.location.reload()}>
            Try again
          </Button>
          <Link to="/" className={buttonClass()}>
            See all tools
          </Link>
        </div>
      </div>
    </div>
  );
}
