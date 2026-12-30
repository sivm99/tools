import { Bell, CheckCheck, Clock, Download } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { hasSecrets, type Job } from "@/lib/offline/job";
import { useJob } from "@/lib/offline/jobs-store";
import type { Unsent } from "@/lib/offline/request";
import { canOfferNotice, doLater } from "@/lib/offline/sync";
import { download } from "@/lib/utils";

const answered = new EventTarget();

function subscribe(changed: () => void) {
  answered.addEventListener("change", changed);
  return () => answered.removeEventListener("change", changed);
}

const askNotice = () =>
  void Notification.requestPermission().then(() =>
    answered.dispatchEvent(new Event("change")),
  );

/** Asks for the permission only when it is pressed, and disappears once there is an answer. */
export function TellMe() {
  const offer = useSyncExternalStore(subscribe, canOfferNotice);
  return (
    offer && (
      <Button onClick={askNotice}>
        <Bell />
        Tell me when it's done
      </Button>
    )
  );
}

const Progress = ({ job, secret }: { job: Job; secret: boolean }) => {
  if (job.state === "done" && job.result) {
    const file = job.result;
    return (
      <Button onClick={() => download(file)}>
        <Download />
        It's ready: download
      </Button>
    );
  }
  if (job.state === "failed") return null;
  return (
    <>
      <p role="status" className="flex items-center gap-2 font-medium">
        <CheckCheck className="size-4 shrink-0" aria-hidden />
        {job.state === "working"
          ? "Working on it now"
          : secret
            ? "It will run when you're back online. Keep this page open: passwords are never saved."
            : "Saved. It will run by itself when you're back online."}
      </p>
      {!secret && <TellMe />}
    </>
  );
};

/** Under an error that came from having no connection. */
export function Later({ unsent }: { unsent: Unsent }) {
  const job = useJob(unsent.id);
  return (
    <div className="mt-2.5 grid gap-2.5">
      {job ? (
        <Progress job={job} secret={hasSecrets(unsent.request.secrets)} />
      ) : (
        <Button onClick={() => void doLater(unsent)}>
          <Clock />
          Do it when I'm back online
        </Button>
      )}
    </div>
  );
}
