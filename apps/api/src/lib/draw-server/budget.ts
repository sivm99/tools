type Rate = { perSecond: number; burst: number };

/** A few times what the page sends at its busiest: dragging and being followed is about 90 a second */
const MESSAGES: Rate = { perSecond: 150, burst: 600 };
/** The burst has room for everything someone drew while offline */
const BYTES: Rate = { perSecond: 512 * 1024, burst: 6 * 1024 * 1024 };

/** What one connection may send. Both fill up again with time. */
export class Budget {
  #messages = MESSAGES.burst;
  #bytes = BYTES.burst;
  #at = performance.now();

  /** False once either has run out */
  spend(messages: number, bytes: number) {
    const now = performance.now();
    const seconds = (now - this.#at) / 1000;
    this.#at = now;
    const left = (have: number, rate: Rate, cost: number) =>
      Math.min(rate.burst, have + seconds * rate.perSecond) - cost;
    this.#messages = left(this.#messages, MESSAGES, messages);
    this.#bytes = left(this.#bytes, BYTES, bytes);
    return this.#messages >= 0 && this.#bytes >= 0;
  }
}
