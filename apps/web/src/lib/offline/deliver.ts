import type { Job } from "./job";
import {
  ApiError,
  dropToken,
  failure,
  getToken,
  readResult,
  toForm,
} from "./request";

export type Outcome =
  | { kind: "done"; file: File }
  | { kind: "failed"; message: string }
  | { kind: "offline" }
  | { kind: "later"; ms: number };

const UPLOAD_MS = 5 * 60_000;
/** Out for a moment, such as during a deploy. */
const RESTING = [502, 503, 504];

function outcomeOf(
  error: ApiError,
  retryAfter: string | null,
  tries: number,
): Outcome {
  if (error.status === 0) return { kind: "offline" };
  if (error.status === 429 || RESTING.includes(error.status)) {
    const asked = Number(retryAfter) * 1000;
    return { kind: "later", ms: asked || 15_000 * 2 ** tries };
  }
  return { kind: "failed", message: error.message };
}

/** The upload broke. Either the connection is gone, or only this job has a problem. */
async function brokenOff(tries: number): Promise<Outcome> {
  dropToken();
  const reachable = await getToken().then(
    () => true,
    () => false,
  );
  return reachable
    ? { kind: "later", ms: 15_000 * 2 ** tries }
    : { kind: "offline" };
}

/** Sends one job. Never throws: what went wrong is part of the answer. */
export async function deliver(job: Job): Promise<Outcome> {
  try {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`/api${job.path}`, {
        method: "POST",
        body: toForm(job.request),
        headers: { "x-tools-token": await getToken() },
        credentials: "same-origin",
        signal: AbortSignal.timeout(UPLOAD_MS),
      });
      if (res.ok) {
        const { file } = readResult(await res.blob(), (name) =>
          res.headers.get(name),
        );
        return { kind: "done", file };
      }
      const error = failure(res.status, await res.text());
      if (error.code !== "stale_token" || attempt)
        return outcomeOf(error, res.headers.get("retry-after"), job.tries);
      dropToken();
    }
  } catch (error) {
    return error instanceof ApiError
      ? outcomeOf(error, null, job.tries)
      : brokenOff(job.tries);
  }
}
