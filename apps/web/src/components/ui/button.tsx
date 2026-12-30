import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const LOOKS = {
  primary:
    "bg-accent text-accent-ink font-semibold hover:brightness-110 active:scale-[0.98]",
  plain: "border bg-surface hover:border-accent active:scale-[0.98]",
  ghost: "text-muted hover:bg-surface-2 hover:text-fg",
};

export const buttonClass = (
  look: keyof typeof LOOKS = "plain",
  className?: string,
) =>
  cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-[15px] transition-[background,border-color,color,scale,filter] duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[18px] [&_svg]:shrink-0",
    LOOKS[look],
    className,
  );

export const Button = ({
  look,
  className,
  ...props
}: ComponentProps<"button"> & { look?: keyof typeof LOOKS }) => (
  <button type="button" {...props} className={buttonClass(look, className)} />
);
