import type { At, Sample } from "$/lib/draw";

/** Wait at least this long, and at most: longer gaps are shown as they are */
const SHORTEST = 40;
const LONGEST = 260;
/** After a rest the hand starts again; it didn't creep along in between */
const REST = 80;
/** Movement that is over is forgotten after this, unless a line is still being drawn from it */
const KEEP = 2000;
const MOST = 20_000;

/**
 * Plays back where a pointer went, a moment late. Messages arrive in bursts and
 * sometimes not at all; what is shown moves as evenly as the hand did. The two
 * clocks are never compared: the fastest message so far tells how they differ.
 */
export class Trail {
  private samples: Sample[] = [];
  /** This browser's clock minus theirs, for a message that wasn't held up */
  private ahead = 0;
  /** How much later than that messages arrive at worst, lately */
  private late = 0;
  private wait = SHORTEST;
  private drawnAt = 0;

  /** Samples may come twice */
  add(trail: readonly Sample[], now: number) {
    const before = this.samples.at(-1)?.[0] ?? -Infinity;
    const fresh = trail.filter(([t]) => t > before);
    const last = fresh.at(-1);
    if (!last) return;
    const gap = now - last[0];
    if (this.samples.length === 0 || gap < this.ahead) this.ahead = gap;
    // clocks drift apart slowly, and a faster way may be gone
    else this.ahead += (gap - this.ahead) * 0.005;
    this.late = Math.max(gap - this.ahead, this.late * 0.97);
    this.samples.push(...fresh);
    if (this.samples.length > MOST)
      this.samples.splice(0, this.samples.length - MOST);
  }

  get empty() {
    return this.samples.length === 0;
  }
  get last(): At | null {
    return this.samples.at(-1)?.[1] ?? null;
  }

  /** The moment, on their clock, that is on screen now */
  time(now: number) {
    const wanted = Math.max(SHORTEST, Math.min(LONGEST, SHORTEST + this.late));
    const passed = Math.max(0, Math.min(100, now - this.drawnAt));
    this.drawnAt = now;
    // wait longer at once, and shorter bit by bit: nobody sees the clock change
    this.wait =
      wanted > this.wait
        ? wanted
        : this.wait + (wanted - this.wait) * (passed / 3000);
    return now - this.ahead - this.wait;
  }

  /** Where the pointer was at that moment, and whether it goes on from there */
  at(time: number): { at: At | null; moving: boolean } {
    const all = this.samples;
    const last = all.at(-1);
    if (!last) return { at: null, moving: false };
    if (time >= last[0]) return { at: last[1], moving: false };
    let i = all.length - 1;
    while (i > 0 && all[i - 1]![0] > time) i--;
    const [until, to] = all[i]!;
    const [from, was] = all[i - 1] ?? [until, null];
    // it comes in where it is first seen, and leaves from where it was last
    if (!was || !to || was[0] !== to[0]) return { at: was, moving: true };
    const start = until - from > REST ? until - REST / 2 : from;
    const part = Math.max(0, (time - start) / (until - start));
    return {
      at: [
        to[0],
        was[1] + (to[1] - was[1]) * part,
        was[2] + (to[2] - was[2]) * part,
      ],
      moving: true,
    };
  }

  /** The way it went from one moment to another */
  between(since: number, until: number): At[] {
    return this.samples.flatMap(([t, at]) =>
      at && t >= since && t <= until ? [at] : [],
    );
  }

  forget(now: number, since = Infinity) {
    const old = Math.min(since, now - this.ahead - KEEP);
    let n = 0;
    while (n < this.samples.length - 1 && this.samples[n]![0] < old) n++;
    if (n > 0) this.samples.splice(0, n);
  }
}
