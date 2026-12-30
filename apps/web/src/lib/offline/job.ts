import type { ToolRequest } from "./request";

export type Job = {
  id: string;
  /** API path. */
  path: string;
  /** The tool's page with its settings, to go back to. */
  page: string;
  /** What it is about: the first file's name. */
  title: string;
  request: ToolRequest;
  state: "waiting" | "working" | "done" | "failed";
  created: number;
  /** Not before this time: the server asked for a break. */
  after: number;
  tries: number;
  finished: number | null;
  result: File | null;
  error: string | null;
};

export interface JobStore {
  list(): Promise<Job[]>;
  /** Null when the job was removed in the meantime. */
  update(id: string, change: Partial<Job>): Promise<Job | null>;
}

const HOUR = 60 * 60_000;
export const KEEP_WAITING = 7 * 24 * HOUR;
export const KEEP_FINISHED = 24 * HOUR;
export const ROOM = 200 * 1024 * 1024;

export const isPending = (job: Job) =>
  job.state === "waiting" || job.state === "working";

export const isExpired = (job: Job, now: number) =>
  job.finished === null
    ? now - job.created > KEEP_WAITING
    : now - job.finished > KEEP_FINISHED;

export const sizeOfJob = ({ request, result }: Job) =>
  [...(request.files ?? []), request.file, result].reduce(
    (sum, file) => sum + (file?.size ?? 0),
    0,
  );

/** Tools send a list of empty passwords for files that aren't locked; those aren't secret. */
export const hasSecrets = (value: unknown): boolean =>
  typeof value === "object" && value !== null
    ? Object.values(value).some(hasSecrets)
    : value !== null && value !== undefined && value !== "";

export function newJob(
  id: string,
  path: string,
  page: string,
  { secrets, ...request }: ToolRequest,
  now: number,
): Job {
  const names = [request.file, ...(request.files ?? [])].flatMap(
    (file) => file?.name ?? [],
  );
  const more = names.length > 1 ? ` and ${names.length - 1} more` : "";
  return {
    id,
    path,
    page,
    title: `${names[0] ?? "Your request"}${more}`,
    request: hasSecrets(secrets) ? { ...request, secrets } : request,
    state: "waiting",
    created: now,
    after: 0,
    tries: 0,
    finished: null,
    result: null,
    error: null,
  };
}
