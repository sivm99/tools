import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { app } from "$/app";
import {
  apply,
  CLOSED,
  diff,
  type Drawing,
  DRAWING_LIMITS,
  emptyDrawing,
  type FromBrowser,
  type FromServer,
  newBlock,
  newShape,
  penShape,
  type Sample,
} from "$/lib/draw";
import { MOST_CONNECTIONS } from "$/lib/draw-server/rooms";

const ORIGIN = "http://localhost:3310";
let host = "";
let ip = 0;
beforeAll(() => {
  app.listen(0);
  host = `localhost:${app.server!.port}`;
});
afterAll(() => app.stop(true));

type Visitor = Record<string, string>;
const newVisitor = (): Visitor => ({
  origin: ORIGIN,
  "x-real-ip": `10.1.0.${++ip}`,
});
async function login(): Promise<Visitor> {
  const headers = newVisitor();
  const res = await fetch(`http://${host}/api/session`, { headers });
  const { data } = (await res.json()) as { data: { token: string } };
  const cookie = res.headers.get("set-cookie")!.split(";")[0]!;
  return { ...headers, cookie, "x-tools-token": data.token };
}
async function call<T = unknown>(
  method: string,
  path: string,
  headers: Visitor,
  body?: unknown,
) {
  const res = await fetch(`http://${host}/api${path}`, {
    method,
    headers: { "content-type": "application/json", ...headers },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  return { status: res.status, ...((await res.json()) as { data: T }) };
}

const sketch: Drawing = {
  ...emptyDrawing("Sketch"),
  blocks: [newBlock("top", "block"), newBlock("a", "person", "top", "left")],
};
const titled = (title: string): Drawing => ({ ...sketch, title });
type Keys = { id: string; editKey: string };
const share = async (doc = sketch) =>
  (await call<Keys>("POST", "/drawings", await login(), doc)).data;
const read = async (id: string) =>
  (await call<{ doc: Drawing }>("GET", `/drawings/${id}`, newVisitor())).data
    .doc;
/** A drawing of about this many bytes, never more */
const huge = (bytes: number): Drawing => {
  const path = "1234 5678 ".repeat(290).trim();
  const line = (i: number) => newShape(`s${i}`, "pen", 0, 0, { path });
  const each = JSON.stringify(line(1000)).length + 1;
  const count = Math.floor((bytes - 100) / each);
  return {
    ...emptyDrawing(),
    shapes: Array.from({ length: count }, (_, i) => line(i)),
  };
};

async function connect(id: string, visitor: Visitor = newVisitor()) {
  // Bun's client can send headers; the type from the DOM doesn't know
  const ws = new WebSocket(`ws://${host}/api/live/drawings/${id}`, {
    headers: visitor,
  } as unknown as string[]);
  const inbox: FromServer[] = [];
  const waiting: (() => void)[] = [];
  let closed = 0;
  const wake = () => waiting.splice(0).forEach((go) => go());
  ws.onmessage = (e) => {
    inbox.push(JSON.parse(e.data as string) as FromServer);
    wake();
  };
  const over = new Promise<number>((done) => {
    ws.onclose = (e) => {
      closed = e.code;
      wake();
      done(e.code);
    };
  });
  const opened = await Promise.race([
    new Promise<boolean>((done) => (ws.onopen = () => done(true))),
    over.then(() => false),
  ]);
  return {
    ws,
    opened,
    over,
    send: (message: FromBrowser) => ws.send(JSON.stringify(message)),
    has: (type: FromServer["type"]) => inbox.some((m) => m.type === type),
    async next<T extends FromServer["type"]>(type: T) {
      for (;;) {
        const i = inbox.findIndex((m) => m.type === type);
        if (i >= 0)
          return inbox.splice(i, 1)[0] as Extract<FromServer, { type: T }>;
        if (closed) throw new Error(`closed with ${closed}`);
        await new Promise<void>((go) => waiting.push(go));
      }
    },
  };
}
async function enter({ id, editKey }: Keys, name: string, self?: string) {
  const guest = await connect(id);
  guest.send({ type: "join", key: editKey, name, ...(self && { self }) });
  return { ...guest, welcome: await guest.next("welcome") };
}

describe("sharing by link", () => {
  test("saves and reads a drawing, and changes it only with its key", async () => {
    const me = await login();
    const { id, editKey } = await share();
    const res = await call("GET", `/drawings/${id}`, me);
    expect(res.data).toMatchObject({ id, doc: sketch });
    expect(JSON.stringify(res)).not.toContain(editKey);

    const put = async (headers: Visitor) =>
      (await call("PUT", `/drawings/${id}`, headers, titled("Changed"))).status;
    expect(await put({ ...me, "x-edit-key": "wrong" })).toBe(403);
    expect(await put(me)).toBe(422);
    expect(await put({ ...newVisitor(), "x-edit-key": editKey })).toBe(403);
    expect((await read(id)).title).toBe("Sketch");
    expect(await put({ ...me, "x-edit-key": editKey })).toBe(200);
    expect((await read(id)).title).toBe("Changed");
  });

  test("refuses what isn't a drawing, and what is too big", async () => {
    const me = await login();
    expect((await call("GET", "/drawings/nope", me)).status).toBe(404);
    const post = async (doc: unknown) =>
      (await call("POST", "/drawings", me, doc)).status;
    expect(
      await post({ ...sketch, blocks: [newBlock("a", "block", "gone")] }),
    ).toBe(422);
    expect(await post({ version: 1, title: "", blocks: [] })).toBe(422);
    expect(await post(huge(DRAWING_LIMITS.bytes - 10_000))).toBe(200);
    expect(await post(huge(DRAWING_LIMITS.bytes + 100_000))).toBe(413);
    expect(await post(huge(2.2 * 1024 * 1024))).toBe(413);
  });

  test("only so many are made in a minute", async () => {
    const me = await login();
    const made = [];
    for (let i = 0; i < 21; i++)
      made.push((await call("POST", "/drawings", me, sketch)).status);
    expect(made.filter((status) => status === 200).length).toBe(20);
    expect(made.at(-1)).toBe(429);
  });
});

describe("who may come into a room", () => {
  test("pages of other sites and bare clients are refused", async () => {
    const { id } = await share();
    const evil = { ...newVisitor(), origin: "https://evil.example" };
    expect((await connect(id, evil)).opened).toBe(false);
    expect((await connect(id, { "x-real-ip": "10.2.0.1" })).opened).toBe(false);
    // what a browser says about the site doesn't matter once the origin is ours
    const odd = { ...newVisitor(), "sec-fetch-site": "same-site" };
    expect((await connect(id, odd)).opened).toBe(true);
  });

  test("a wrong key and a missing drawing are refused", async () => {
    const [mine, other] = [await share(), await share()];
    const wrong = [
      { id: mine.id, key: other.editKey },
      { id: "nope", key: mine.editKey },
    ];
    for (const { id, key } of wrong) {
      const eve = await connect(id);
      eve.send({ type: "join", key, name: "Eve" });
      expect(await eve.over).toBe(CLOSED.noDrawing);
    }
  });

  test("one visitor has only so many connections", async () => {
    const { id } = await share();
    const visitor = newVisitor();
    const all = [];
    for (let i = 0; i < MOST_CONNECTIONS; i++)
      all.push(await connect(id, visitor));
    expect(all.every((c) => c.opened)).toBe(true);
    // the rate limit answers first
    expect((await connect(id, visitor)).opened).toBe(false);
    for (const c of all) c.ws.close();
  });
});

describe("drawing together", () => {
  test("an edit reaches the others, and the link shows it at once", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    expect(ann.welcome).toMatchObject({ doc: sketch, people: [], done: 0 });
    const bob = await enter(keys, "Bob");
    expect(bob.welcome.people).toMatchObject([{ name: "Ann", color: 0 }]);
    expect((await ann.next("person")).person.name).toBe("Bob");

    const next = { ...sketch, shapes: [newShape("h", "text", 10, -80)] };
    ann.send({ type: "edit", ops: diff(sketch, next) });
    expect((await ann.next("accepted")).fix).toEqual([]);
    expect(apply(sketch, (await bob.next("edit")).ops)).toEqual(next);
    expect(await read(keys.id)).toEqual(next);

    const carry = {
      label: "Block",
      block: "a",
      over: null,
      from: [1, 2] as [number, number],
    };
    bob.send({ type: "spot", change: { carry } });
    expect((await ann.next("spot")).change).toEqual({ carry });

    bob.ws.close();
    expect((await ann.next("left")).id).toBe(bob.welcome.you.id);
    ann.ws.close();
    await ann.over;
    expect(await read(keys.id)).toEqual(next);
  });

  test("saving with the key while people draw reaches them too", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    const me = { ...(await login()), "x-edit-key": keys.editKey };
    await call("PUT", `/drawings/${keys.id}`, me, titled("From outside"));
    expect(apply(sketch, (await ann.next("edit")).ops)).toEqual(
      titled("From outside"),
    );
  });

  test("a block added under one that was just removed goes with it", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    const bob = await enter(keys, "Bob");
    const without = { ...sketch, blocks: [sketch.blocks[0]!] };
    ann.send({ type: "edit", ops: diff(sketch, without) });
    const removed = (await bob.next("edit")).ops;
    const child = newBlock("b", "block", "a", "left");
    const mine = diff(sketch, { ...sketch, blocks: [...sketch.blocks, child] });
    bob.send({ type: "edit", ops: mine });
    const { fix } = await bob.next("accepted");
    expect(apply(apply(apply(sketch, removed), mine), fix)).toEqual(without);

    const loop = [{ path: ["blocks", "top", "parent"], value: "top" }];
    bob.send({ type: "edit", ops: loop });
    await bob.next("refused");
  });

  test("a page that comes back sends what never arrived, and nothing twice", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    const bob = await enter(keys, "Bob", "bobs-page");
    await ann.next("person");
    const star = newShape("star", "star", 0, 0);
    const first = { ...sketch, shapes: [star] };
    bob.send({ type: "edit", n: 1, ops: diff(sketch, first) });
    await ann.next("edit");
    // Ann removes it again; Bob's connection dies before he hears that his edit arrived
    ann.send({ type: "edit", ops: diff(first, sketch) });
    await ann.next("accepted");
    bob.ws.close();
    await bob.over;

    const again = await enter(keys, "Bob", "bobs-page");
    expect(again.welcome).toMatchObject({ done: 1, doc: sketch });
    const second = diff(sketch, titled("Bob's"));
    again.send({ type: "edit", n: 2, ops: second });
    await again.next("accepted");
    expect((await ann.next("edit")).ops).toEqual(second);
    expect(await read(keys.id)).toEqual(titled("Bob's"));
  });

  test("what arrived is remembered after the last one left", async () => {
    const keys = await share();
    const bob = await enter(keys, "Bob", "bobs-page");
    bob.send({ type: "edit", n: 7, ops: diff(sketch, titled("Mine")) });
    await bob.next("accepted");
    bob.ws.close();
    await bob.over;
    await Bun.sleep(20);
    const again = await enter(keys, "Bob", "bobs-page");
    expect(again.welcome).toMatchObject({ done: 7, doc: titled("Mine") });
  });

  test("a page whose old connection never closed takes over its place", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    const bob = await enter(keys, "Bob", "bobs-page");
    await ann.next("person");
    bob.send({ type: "spot", change: { selected: "top" } });
    await ann.next("spot");
    const again = await enter(keys, "Bob", "bobs-page");
    expect(again.welcome.you).toEqual(bob.welcome.you);
    expect(again.welcome.people.map((p) => p.name)).toEqual(["Ann"]);
    expect((await ann.next("spot")).change).toEqual({
      selected: "",
      carry: null,
    });
    expect((await ann.next("person")).here).toBe(true);
    await bob.over;
    expect(ann.has("left")).toBe(false);
  });

  test("pointers go to everyone else, and a camera only to those who follow", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    const bob = await enter(keys, "Bob");
    const eve = await enter(keys, "Eve");
    const { id } = ann.welcome.you;
    const trail: Sample[] = [
      [10, ["", 1, 1]],
      [18, ["", 1, 2]],
    ];
    ann.send({ type: "trail", trail });
    expect((await bob.next("trails")).trails).toEqual([[id, trail]]);

    bob.send({ type: "follow", id });
    expect((await ann.next("followers")).count).toBe(1);
    ann.send({ type: "camera", camera: ["", 0, 0, 800, 600] });
    expect((await bob.next("camera")).camera).toEqual(["", 0, 0, 800, 600]);
    ann.send({ type: "edit", ops: diff(sketch, titled("After")) });
    await eve.next("edit");
    expect(eve.has("camera")).toBe(false);
    bob.ws.close();
    expect((await ann.next("followers")).count).toBe(0);
  });
});

describe("what a room puts up with", () => {
  test("an edit that makes no sense is refused, and the connection stays", async () => {
    const ann = await enter(await share(), "Ann");
    const path = ["x".repeat(99)];
    ann.send({ type: "edit", ops: [{ path, value: 1 }] });
    await ann.next("refused");
    ann.ws.send(JSON.stringify({ type: "from-another-version" }));
    ann.send({ type: "ping" });
    await ann.next("pong");
  });

  test("anything that isn't a message closes it", async () => {
    const { id } = await share();
    const deep = "[".repeat(200_000) + "]".repeat(200_000);
    for (const junk of ["hello", "5", deep, new Uint8Array(8)]) {
      const eve = await connect(id);
      eve.ws.send(junk);
      expect(await eve.over).toBe(CLOSED.badMessage);
    }
  });

  test("a full drawing takes no more, but can be made smaller", async () => {
    const full = huge(DRAWING_LIMITS.bytes - 2000);
    const ann = await enter(await share(full), "Ann");
    const points = Array.from({ length: 700 }, (_, i) => ({ x: i, y: i }));
    const more = [1, 2, 3, 4, 5].map((n) =>
      penShape(`more${n}`, "pen", points),
    );
    const grow = diff(full, { ...full, shapes: [...full.shapes, ...more] });
    ann.send({ type: "edit", ops: grow });
    expect((await ann.next("refused")).tooBig).toBe(true);
    const fewer = { ...full, shapes: full.shapes.slice(9) };
    ann.send({ type: "edit", ops: diff(full, fewer) });
    await ann.next("accepted");
    ann.send({ type: "edit", ops: grow });
    await ann.next("accepted");
  });

  test("a flood of messages is closed, a busy hand isn't", async () => {
    const keys = await share();
    const ann = await enter(keys, "Ann");
    const eve = await enter(keys, "Eve");
    for (let i = 0; i < 300; i++)
      ann.send({ type: "trail", trail: [[i, ["", i, i]]] });
    ann.send({ type: "ping" });
    await ann.next("pong");
    for (let i = 0; i < 2000; i++) eve.send({ type: "ping" });
    expect(await eve.over).toBe(CLOSED.tooFast);
    expect((await ann.next("left")).id).toBe(eve.welcome.you.id);
  });

  test("a flood of bytes is closed too", async () => {
    const eve = await enter(await share(), "Eve");
    const lump = JSON.stringify({ type: "x", much: "x".repeat(1_900_000) });
    for (let i = 0; i < 5; i++) eve.ws.send(lump);
    expect(await eve.over).toBe(CLOSED.tooFast);
  });
});
