import { AppError } from "$/lib/errors";

/** At most `size` jobs at once and `queue` more waiting; the rest are told to come back. */
export class Slots {
  #free: number;
  #waiting: (() => void)[] = [];

  constructor(
    size: number,
    readonly queue: number,
  ) {
    this.#free = size;
  }

  async use<T>(job: () => Promise<T>): Promise<T> {
    if (this.#free > 0) this.#free--;
    else {
      if (this.#waiting.length >= this.queue)
        throw new AppError(
          503,
          "It's busy right now. Try again in a minute.",
          "busy",
        );
      await new Promise<void>((resolve) => this.#waiting.push(resolve));
    }
    try {
      return await job();
    } finally {
      const next = this.#waiting.shift();
      if (next) next();
      else this.#free++;
    }
  }
}
