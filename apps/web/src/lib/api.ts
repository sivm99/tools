import type { Secrets } from "$/lib/tools/common";

import { useProgress } from "@/stores/progress-store";

import {
  ApiError,
  dropToken,
  failure,
  getToken,
  type Meta,
  readResult,
  toForm,
  type ToolRequest as AnyRequest,
  type ToolResult,
  unreachable,
} from "./offline/request";

export { ApiError, type Meta, type ToolResult };

/** XMLHttpRequest, because fetch can't tell how much of an upload is done. */
function upload(
  path: string,
  body: XMLHttpRequestBodyInit,
  headers: Record<string, string>,
  signal?: AbortSignal,
  method = "POST",
) {
  const { set, clear } = useProgress.getState();
  return new Promise<XMLHttpRequest>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open(method, `/api${path}`);
    xhr.responseType = "blob";
    for (const [name, value] of Object.entries(headers))
      xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => set(path, e.loaded / e.total);
    xhr.onload = () => resolve(xhr);
    xhr.onerror = () => reject(unreachable());
    xhr.onabort = () => reject(new DOMException("Stopped", "AbortError"));
    xhr.onloadend = () => {
      clear(path);
      signal?.removeEventListener("abort", abort);
    };
    signal?.addEventListener("abort", abort);
    xhr.send(body);
  });
}

async function post(
  path: string,
  body: XMLHttpRequestBodyInit,
  signal?: AbortSignal,
  headers: Record<string, string> = {},
  method = "POST",
): Promise<XMLHttpRequest> {
  for (let attempt = 0; ; attempt++) {
    const auth = { ...headers, "x-tools-token": await getToken() };
    signal?.throwIfAborted();
    const xhr = await upload(path, body, auth, signal, method);
    if (xhr.status < 400) return xhr;
    const error = failure(xhr.status, await (xhr.response as Blob).text());
    if (error.code !== "stale_token" || attempt) throw error;
    dropToken();
  }
}

type ToolRequest = AnyRequest & { secrets?: Partial<Secrets> };

/** Without a connection the error carries the request, so <Notice> can offer to send it later. */
function keepUnsent(error: unknown, path: string, request: ToolRequest) {
  if (error instanceof ApiError && error.status === 0)
    error.unsent = { id: crypto.randomUUID(), path, request };
  return error;
}

/** Sends files to a tool that answers with a file. */
export async function runTool<M = Meta>(
  path: string,
  request: ToolRequest,
  signal?: AbortSignal,
): Promise<ToolResult<M>> {
  const xhr = await post(path, toForm(request), signal).catch(
    (error: unknown) => {
      throw keepUnsent(error, path, request);
    },
  );
  return readResult(xhr.response as Blob, (name) =>
    xhr.getResponseHeader(name),
  );
}

/** Sends files to a tool that answers with facts. */
export async function askTool<T>(
  path: string,
  request: ToolRequest,
  signal?: AbortSignal,
): Promise<T> {
  const xhr = await post(path, toForm(request), signal);
  return (JSON.parse(await (xhr.response as Blob).text()) as { data: T }).data;
}

export async function postJson<T>(path: string, body: object): Promise<T> {
  const xhr = await post(path, JSON.stringify(body), undefined, {
    "content-type": "application/json",
  });
  return (JSON.parse(await (xhr.response as Blob).text()) as { data: T }).data;
}

export async function putJson<T>(
  path: string,
  body: object,
  headers: Record<string, string> = {},
): Promise<T> {
  const xhr = await post(
    path,
    JSON.stringify(body),
    undefined,
    { ...headers, "content-type": "application/json" },
    "PUT",
  );
  return (JSON.parse(await (xhr.response as Blob).text()) as { data: T }).data;
}

export async function getJson<T>(path: string, signal?: AbortSignal) {
  const res = await fetch(`/api${path}`, { signal }).catch(() => {
    throw unreachable();
  });
  const text = await res.text();
  if (!res.ok) throw failure(res.status, text);
  return (JSON.parse(text) as { data: T }).data;
}
