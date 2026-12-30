import type { PdfErrorCode, PdfPage } from "./protocol";

type Exports = {
  memory: WebAssembly.Memory;
  alloc(len: number): number;
  free(ptr: number, len: number): void;
  open(ptr: number, len: number, password: number, passwordLen: number): number;
  close(handle: number): void;
  page_count(handle: number): number;
  page_width(handle: number, page: number): number;
  page_height(handle: number, page: number): number;
  render(handle: number, page: number, width: number): number;
  image_width(): number;
  image_height(): number;
};

const STATUS: Record<number, PdfErrorCode> = {
  [-1]: "password_needed",
  [-2]: "wrong_password",
};

export class OpenError extends Error {
  readonly code: PdfErrorCode;
  constructor(code: PdfErrorCode) {
    super(code);
    this.code = code;
  }
}

/** `engine/crates/preview` behind typed calls. */
export class Engine {
  readonly #wasm: Exports;

  constructor(instance: WebAssembly.Instance) {
    this.#wasm = instance.exports as Exports;
  }

  static async load(url: string) {
    const { instance } = await WebAssembly.instantiateStreaming(fetch(url));
    return new Engine(instance);
  }

  #put(bytes: Uint8Array) {
    const ptr = this.#wasm.alloc(bytes.length) >>> 0;
    new Uint8Array(this.#wasm.memory.buffer, ptr, bytes.length).set(bytes);
    return ptr;
  }

  open(bytes: Uint8Array, password: string) {
    const secret = new TextEncoder().encode(password);
    const secretPtr = this.#put(secret);
    const handle = this.#wasm.open(
      this.#put(bytes),
      bytes.length,
      secretPtr,
      secret.length,
    );
    this.#wasm.free(secretPtr, secret.length);
    if (handle < 0) throw new OpenError(STATUS[handle] ?? "damaged");
    return handle;
  }

  close(handle: number) {
    this.#wasm.close(handle);
  }

  pages(handle: number): PdfPage[] {
    return Array.from({ length: this.#wasm.page_count(handle) }, (_, page) => ({
      width: this.#wasm.page_width(handle, page),
      height: this.#wasm.page_height(handle, page),
    }));
  }

  render(handle: number, page: number, width: number) {
    const ptr = this.#wasm.render(handle, page, width) >>> 0;
    if (!ptr) throw new OpenError("damaged");
    const w = this.#wasm.image_width();
    const h = this.#wasm.image_height();
    const pixels = new Uint8ClampedArray(
      this.#wasm.memory.buffer,
      ptr,
      w * h * 4,
    );
    return new ImageData(pixels.slice(), w, h);
  }
}
