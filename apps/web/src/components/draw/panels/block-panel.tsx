import {
  type Block,
  type BlockKind,
  blockTitle,
  canHold,
  unlinkBlock,
} from "$/lib/draw";
import { Copy, Move, Trash2, Unlink } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";

import { treeLook } from "../canvas/spots";
import { copyAll, removeAll } from "../store/arrange";
import { editBlock, editBlocks, editTree } from "../store/edit";
import { useDraw } from "../store/state";
import { Choice, TextArea, TextInput } from "./fields";
import { Panel } from "./panel";
import { ColorField } from "./style-fields";

const KINDS: { value: BlockKind; label: string }[] = [
  { value: "block", label: "Block" },
  { value: "person", label: "Person" },
  { value: "note", label: "Note" },
];

/** Everything about the selected block. */
export function BlockPanel({ block: b }: { block: Block }) {
  const viewing = useDraw((s) => s.viewing);
  return (
    <Panel title={blockTitle(b)}>
      {viewing ? <Facts block={b} /> : <Fields key={b.id} block={b} />}
    </Panel>
  );
}

function Fields({ block: b }: { block: Block }) {
  const blocks = useDraw((s) => s.file.drawing.blocks);
  const hasKids = useMemo(
    () => blocks.some((other) => other.parent === b.id),
    [blocks, b.id],
  );
  const set = (change: Partial<Block>) => editBlock(b.id, change);
  return (
    <>
      <Choice
        label="What it is"
        help="kind"
        options={hasKids ? KINDS.filter((k) => k.value !== "note") : KINDS}
        value={b.kind}
        onChange={(kind) => set({ kind })}
      />
      <TextInput
        label={b.kind === "note" ? "Heading" : "Name"}
        help="name"
        maxLength={80}
        value={b.label}
        onChange={(label) => set({ label })}
      />
      {b.kind === "person" && (
        <>
          <TextInput
            label="Role"
            help="role"
            maxLength={60}
            placeholder="For example Designer"
            value={b.role}
            onChange={(role) => set({ role })}
          />
          <TextInput
            label="Email"
            help="contact"
            inputMode="email"
            maxLength={120}
            value={b.email}
            onChange={(email) => set({ email })}
          />
          <TextInput
            label="Phone"
            help="contact"
            inputMode="tel"
            maxLength={30}
            value={b.phone}
            onChange={(phone) => set({ phone })}
          />
        </>
      )}
      <TextArea
        label="Note"
        help="note"
        maxLength={500}
        value={b.note}
        onChange={(note) => set({ note })}
      />
      <ColorField usual value={b.color} onChange={(color) => set({ color })} />
      <PlaceFields block={b} hasKids={hasKids} />
      <div className="grid grid-cols-2 gap-2">
        <Button
          className="px-2"
          onClick={() => useDraw.setState({ moving: b.id, details: null })}
        >
          <Move /> Move
        </Button>
        <Button className="px-2" onClick={() => copyAll([b.id])}>
          <Copy /> Duplicate
        </Button>
        <Button
          className="px-2"
          disabled={b.parent === null}
          onClick={() =>
            editBlocks(`unlink-${b.id}`, (all) => unlinkBlock(all, b.id))
          }
        >
          <Unlink /> Cut line
        </Button>
        <Button className="px-2 text-danger" onClick={() => removeAll([b.id])}>
          <Trash2 /> Remove
        </Button>
      </div>
    </>
  );
}

/** Where it hangs, and how the whole tree around it looks. */
function PlaceFields({
  block: b,
  hasKids,
}: {
  block: Block;
  hasKids: boolean;
}) {
  const blocks = useDraw((s) => s.file.drawing.blocks);
  const look = treeLook(blocks, b.id);
  const down = look.flow === "down";
  const top = blocks.find((other) => other.id === b.parent)?.parent === null;
  return (
    <>
      {b.parent !== null && (down || top) && (
        <Choice
          label="Side"
          help="side"
          options={[
            { value: "left", label: "Left" },
            ...(down ? [{ value: "below", label: "Below" } as const] : []),
            { value: "right", label: "Right" },
          ]}
          value={!down && b.side === "below" ? "right" : b.side}
          onChange={(side) => editBlock(b.id, { side, dx: 0, dy: 0 })}
        />
      )}
      {(b.parent !== null || (hasKids && canHold(b))) && (
        <>
          <Choice
            label="Lines of this tree"
            help="lines"
            options={[
              { value: "curved", label: "Curved" },
              { value: "elbow", label: "Square" },
              { value: "straight", label: "Straight" },
            ]}
            value={look.lines}
            onChange={(lines) => editTree(b.id, { lines })}
          />
          <Choice
            label="Tree grows"
            help="flow"
            options={[
              { value: "down", label: "Down" },
              { value: "across", label: "Sideways" },
            ]}
            value={look.flow}
            onChange={(flow) => editTree(b.id, { flow })}
          />
        </>
      )}
    </>
  );
}

function Facts({ block: b }: { block: Block }) {
  const facts = [
    ["Role", b.role],
    ["Email", b.email],
    ["Phone", b.phone],
    ["Note", b.note],
  ].filter(([, value]) => value);
  if (facts.length === 0)
    return <p className="text-muted">Nothing more is written on this one.</p>;
  return (
    <dl className="grid gap-3 select-text">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="wrap-anywhere whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
