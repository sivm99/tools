import { apply, diff, type FromServer, type Person } from "$/lib/draw";

import { keepMine, rebase, sendSoon, unsent } from "./edits";
import { link, nobody } from "./link";
import { placeOf, spots, spotsMoved, useLive } from "./people";
import { hearTrail, sendMoveSoon } from "./presence";

type Message<T extends FromServer["type"]> = Extract<FromServer, { type: T }>;

function welcome({ doc, you, people, done }: Message<"welcome">) {
  const { sent } = link;
  // back after a lost connection, or the first one here: keep what was changed in between
  const before = link.agreed;
  // it arrived, only the answer got lost: sending it again could undo what others did since
  if (before && sent && sent.n <= done) link.agreed = apply(before, sent.ops);
  useLive.setState({ me: you, following: null });
  link.sent = null;
  link.compared = { doc: null, agreed: null };
  if (link.agreed) rebase(doc, diff(link.agreed, doc));
  else {
    link.agreed = doc;
    link.host!.enter(doc);
  }
  Object.assign(link, {
    tries: 0,
    askedAt: 0,
    joinedAt: Date.now(),
    followers: 0,
    spotSent: nobody,
    told: -1,
    hand: link.hand.slice(-1),
  });
  spots.clear();
  for (const { id, at, spot } of people)
    spots.set(id, { ...placeOf(id), ...spot, at });
  useLive.setState({
    status: "on",
    people: people.map(({ id, name, color }) => ({ id, name, color })),
  });
  sendMoveSoon();
  sendSoon();
  spotsMoved();
}

function accepted({ fix }: Message<"accepted">) {
  if (link.agreed === null || !link.sent) return;
  const mine = unsent();
  link.agreed = apply(apply(link.agreed, link.sent.ops), fix);
  link.sent = null;
  if (fix.length > 0) link.host!.adopt(keepMine(link.agreed, mine), fix);
  else link.host!.agreed();
  sendSoon();
}

function refused({ tooBig }: Message<"refused">) {
  if (link.agreed === null) return;
  // only what was refused goes; what was done since stays
  const mine = unsent();
  link.sent = null;
  link.host!.adopt(keepMine(link.agreed, mine), []);
  link.host!.notify(
    tooBig
      ? "This drawing is full, so that was taken back. Remove something first."
      : "That change clashed with someone else's, so it was taken back",
  );
}

function heardPerson(person: Person, here: boolean) {
  const { people } = useLive.getState();
  // back on a new connection: what was known of them is over
  if (here) spots.delete(person.id);
  const known = people.some((p) => p.id === person.id);
  useLive.setState({
    people: known
      ? people.map((p) => (p.id === person.id ? person : p))
      : [...people, person],
  });
  if (!known) link.host!.notify(`${person.name} joined`);
  // alone in the room, nobody was told where this pointer is
  sendMoveSoon();
}

export function receive(message: FromServer) {
  switch (message.type) {
    case "welcome":
      return welcome(message);
    case "edit":
      if (link.agreed !== null)
        rebase(apply(link.agreed, message.ops), message.ops);
      return;
    case "accepted":
      return accepted(message);
    case "refused":
      return refused(message);
    case "person":
      return heardPerson(message.person, message.here === true);
    case "left":
      spots.delete(message.id);
      useLive.setState((s) => ({
        people: s.people.filter((p) => p.id !== message.id),
        following: s.following === message.id ? null : s.following,
      }));
      return spotsMoved();
    case "trails":
      for (const [id, trail] of message.trails) hearTrail(id, trail);
      return spotsMoved();
    case "spot":
      spots.set(message.id, { ...placeOf(message.id), ...message.change });
      return spotsMoved();
    case "camera":
      spots.set(message.id, {
        ...placeOf(message.id),
        camera: message.camera,
      });
      spotsMoved();
      // whoever follows this browser sees what it follows
      return sendMoveSoon();
    case "followers":
      link.followers = message.count;
      link.cameraSent = "";
      return sendMoveSoon();
  }
}
