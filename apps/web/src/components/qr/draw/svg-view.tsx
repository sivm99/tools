import { createElement, type ReactNode } from "react";

import type { SvgNode } from "./node";

/** Only what is new fades in, so a change of one part leaves the rest still. */
const fadeIn = (element: SVGElement | null) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  element?.animate(
    { opacity: [0.25, 1] },
    { duration: 280, easing: "ease-out" },
  );
};

function draw(item: SvgNode | string, key: number, live: boolean): ReactNode {
  if (typeof item === "string") return item;
  const isPath = live && item.tag === "path";
  return createElement(
    item.tag,
    {
      key: isPath ? `${key}${item.attrs.d}` : key,
      ref: isPath ? fadeIn : undefined,
      className: live ? "transition-[fill,stroke] duration-300" : undefined,
      ...item.attrs,
    },
    ...(item.children?.map((child, i) => draw(child, i, live)) ?? []),
  );
}

/** Puts a drawing on the page. `live` eases its changes. */
export const SvgView = ({
  root,
  label,
  className,
  live = false,
}: {
  root: SvgNode;
  /** Left out when the drawing is decoration. */
  label?: string;
  className?: string;
  live?: boolean;
}) => (
  <svg
    viewBox={String(root.attrs.viewBox)}
    className={className}
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={!label}
  >
    {root.children?.map((child, i) => draw(child, i, live))}
  </svg>
);
