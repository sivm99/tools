export type PdfPage = { width: number; height: number };
export type PdfInfo = { pages: PdfPage[] };
export type PdfErrorCode = "password_needed" | "wrong_password" | "damaged";

type Target = { id: number; doc: number; file: File; password: string };
export type InfoRequest = Target & { kind: "info" };
export type RenderRequest = Target & {
  kind: "render";
  page: number;
  width: number;
};
export type Request = InfoRequest | RenderRequest;

/** `start` tells which request a hang belongs to. `crash` means the worker can't be used any more. */
export type Response =
  | { kind: "start"; id: number }
  | { kind: "done"; id: number; result: PdfInfo | ImageBitmap }
  | { kind: "failed"; id: number; code: PdfErrorCode | "unavailable" }
  | { kind: "crash"; id: number };
