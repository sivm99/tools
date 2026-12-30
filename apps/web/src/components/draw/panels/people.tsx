import type { Person } from "$/lib/draw";
import { LogOut } from "lucide-react";

import { Help } from "@/components/help/help";
import { Button } from "@/components/ui/button";

import { personColor } from "../canvas/rings";
import { useLive } from "../live/people";
import { followPerson, rename } from "../live/presence";
import { initials } from "../look/colors";
import { leaveRoom } from "../store/files";
import { notify } from "../store/state";
import { TextInput } from "./fields";
import { closeAround, Popover } from "./popover";

const Face = ({ person }: { person: Person }) => (
  <span
    aria-hidden
    className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-surface text-[11px] font-bold text-white"
    style={{ background: personColor(person.color) }}
  >
    {initials(person.name)}
  </span>
);

/** Who is here right now; nothing when drawing alone. */
export function People() {
  const status = useLive((s) => s.status);
  const me = useLive((s) => s.me);
  const people = useLive((s) => s.people);
  if (status === "off") return null;
  const connected = status === "on" && me !== null;
  const shown = connected ? [me, ...people] : [];
  return (
    <Popover
      label={connected ? `${shown.length} on this drawing` : "Not connected"}
      className="flex h-10 shrink-0 items-center rounded-control px-1.5 hover:bg-surface-2"
      boxClass="w-72 p-4"
      trigger={
        connected ? (
          <span className="flex items-center -space-x-2">
            {shown.slice(0, 3).map((person, i) => (
              <span key={person.id} className={i > 0 ? "max-sm:hidden" : ""}>
                <Face person={person} />
              </span>
            ))}
            {people.length > 0 && (
              <span className="pl-3 text-xs font-semibold text-muted">
                {shown.length}
              </span>
            )}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <span className="size-2 animate-pulse rounded-full bg-links" />
            <span className="max-sm:sr-only">Connecting</span>
          </span>
        )
      }
    >
      <PeopleList connected={connected} />
    </Popover>
  );
}

function PeopleList({ connected }: { connected: boolean }) {
  const people = useLive((s) => s.people);
  const name = useLive((s) => s.name);
  const following = useLive((s) => s.following);
  return (
    <div className="grid gap-3">
      <h2 className="flex items-center gap-1.5 font-display font-semibold">
        Drawing together
        <Help topic="/draw#together" label="Drawing together" />
      </h2>
      {!connected && (
        <p className="rounded-control bg-surface-2 px-3 py-2 text-sm">
          Not connected right now. Keep drawing: your changes are sent when
          you're back.
        </p>
      )}
      <TextInput
        label="Your name"
        maxLength={24}
        value={name}
        onChange={rename}
      />
      {people.length > 0 && (
        <ul className="-mx-2 max-h-60 overflow-y-auto">
          {people.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                aria-pressed={following === person.id}
                className="draw-row"
                onClick={(e) => {
                  closeAround(e.currentTarget);
                  followPerson(following === person.id ? null : person.id);
                }}
              >
                <Face person={person} />
                <span className="min-w-0 flex-1 truncate">{person.name}</span>
                <span className="text-xs text-muted">
                  {following === person.id ? "Following" : "Follow"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {connected && people.length === 0 && (
        <p className="text-sm text-muted">
          Nobody else is here yet. Send them the link from Share.
        </p>
      )}
      <Button
        onClick={(e) => {
          closeAround(e.currentTarget);
          leaveRoom(true);
          notify("You left. This is now your own copy.");
        }}
      >
        <LogOut /> Leave
      </Button>
    </div>
  );
}

/** A frame around the page while it follows someone. Moving the page, or Stop, ends it. */
export function Following() {
  const person = useLive((s) => s.people.find((p) => p.id === s.following));
  if (!person) return null;
  const color = personColor(person.color);
  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 border-3"
      style={{ borderColor: color }}
    >
      <button
        type="button"
        onClick={() => followPerson(null)}
        className="pointer-events-auto absolute top-20 left-1/2 flex h-10 max-w-[90%] -translate-x-1/2 items-center gap-2 rounded-control px-3.5 text-sm font-semibold text-white"
        style={{ background: color }}
      >
        <span className="truncate">Following {person.name}</span>
        <span className="opacity-80">Stop</span>
      </button>
    </div>
  );
}
