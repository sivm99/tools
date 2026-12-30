import { Globe, Plus, X } from "lucide-react";

import { blobUrl } from "@/lib/utils";

import type { IconSet } from "./favicon";

const Tab = ({ set, name }: { set: IconSet; name: string }) => (
  <figure className="panel w-full overflow-hidden">
    <div className="flex items-end gap-1 bg-surface-2 px-3 pt-2.5">
      <span className="flex h-10 w-[min(15rem,62%)] items-center gap-2.5 rounded-t-xl bg-surface px-3 text-[13px]">
        <img
          src={blobUrl(set.tabs[1]!.file)}
          alt="The icon in a browser tab"
          className="size-4"
        />
        <span className="flex-1 truncate">{name}</span>
        <X className="size-3.5 text-muted" aria-hidden />
      </span>
      <span className="flex h-10 items-center gap-2.5 px-3 text-[13px] text-muted">
        <Globe className="size-4" aria-hidden />
        <span className="hidden sm:inline">New tab</span>
        <Plus className="size-3.5" aria-hidden />
      </span>
    </div>
    <div className="flex items-end justify-center gap-6 px-4 py-6">
      {[
        ...set.tabs.map(({ size, file }) => ({ size, file, side: size })),
        { size: 192, file: set.small, side: 96 },
      ].map(({ size, file, side }) => (
        <span
          key={size}
          className="grid justify-items-center gap-2 font-mono text-xs text-muted"
        >
          <img src={blobUrl(file)} alt="" width={side} height={side} />
          {size}
        </span>
      ))}
    </div>
  </figure>
);

const Shortcut = ({
  src,
  name,
  mask,
}: {
  src: File;
  name: string;
  mask: string;
}) => (
  <span className="grid justify-items-center gap-1.5">
    <img src={blobUrl(src)} alt="" className={`size-15 ${mask}`} />
    <span className="w-17 truncate text-center text-[11px] font-medium text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.5)]">
      {name}
    </span>
  </span>
);

const Empty = () => <span className="size-15 rounded-[23%] bg-white/18" />;

const Phone = ({ set, name }: { set: IconSet; name: string }) => (
  <figure
    aria-label="The icon on a phone's home screen"
    className="w-[252px] rounded-[38px] border-[7px] border-[#1a1f27] bg-[linear-gradient(160deg,#2c5f8a,#6a4c93_55%,#c06c5b)] px-4 pt-3 pb-6 shadow-panel"
  >
    <span className="mx-auto mb-6 block h-5 w-20 rounded-full bg-black" />
    <div className="grid grid-cols-3 justify-items-center gap-x-2 gap-y-4">
      <Shortcut src={set.apple} name={name} mask="rounded-[23%]" />
      <Empty />
      <Empty />
      <Empty />
      <Shortcut src={set.maskable} name={name} mask="rounded-full" />
      <Empty />
    </div>
    <figcaption className="mt-5 text-center text-xs text-white/85">
      iPhone above, Android below
    </figcaption>
  </figure>
);

export const FaviconPreview = ({
  set,
  name,
}: {
  set: IconSet;
  name: string;
}) => (
  <div className="rise grid w-full max-w-4xl items-center justify-items-center gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
    <Tab set={set} name={name || "My site"} />
    <Phone set={set} name={name || "My site"} />
  </div>
);
