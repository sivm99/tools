/** Talking to a tool on the server. Shared by the page and the service worker. */

export type ToolRequest = {
  files?: File[];
  file?: File;
  options?: object;
  secrets?: object;
};
/** A request that never reached the server and can be sent later. */
export type Unsent = {
  id: string;
  path: string;
  request: ToolRequest;
};

export type Meta = Record<string, unknown>;
export type ToolResult<M = Meta> = { file: File; meta: M };

export class ApiError extends Error {
  unsent?: Unsent;

  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null = null,
  ) {
    super(message);
  }
}

export const unreachable = () =>
  new ApiError("Can't reach the server. Check your connection.", 0);

export function failure(status: number, body: string) {
  try {
    const { message, code } = JSON.parse(body) as {
      message: string;
      code: string | null;
    };
    return new ApiError(message, status, code);
  } catch {
    return new ApiError(
      status === 413
        ? "That's too large to upload"
        : "The server didn't answer. Try again in a moment.",
      status,
    );
  }
}

let token: Promise<string> | null = null;

export function getToken() {
  token ??= fetch("/api/session", {
    credentials: "same-origin",
    signal: AbortSignal.timeout(20_000),
  })
    .then(async (res) => {
      if (!res.ok) throw failure(res.status, await res.text());
      return ((await res.json()) as { data: { token: string } }).data.token;
    })
    .catch((error: unknown) => {
      token = null;
      throw error instanceof ApiError ? error : unreachable();
    });
  return token;
}

export const dropToken = () => {
  token = null;
};

export function toForm({ files, file, options, secrets }: ToolRequest) {
  const form = new FormData();
  for (const item of files ?? []) form.append("files", item);
  if (file) form.set("file", file);
  if (options) form.set("options", JSON.stringify(options));
  if (secrets) form.set("secrets", JSON.stringify(secrets));
  return form;
}

export function readResult<M = Meta>(
  blob: Blob,
  header: (name: string) => string | null,
): ToolResult<M> {
  const disposition = header("content-disposition") ?? "";
  const name = decodeURIComponent(disposition.split("UTF-8''")[1] ?? "file");
  const meta = header("x-tools-meta");
  return {
    file: new File([blob], name, { type: blob.type }),
    meta: (meta ? JSON.parse(decodeURIComponent(meta)) : {}) as M,
  };
}
