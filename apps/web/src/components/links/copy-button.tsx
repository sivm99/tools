import { Copy } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export const copyText = (text: string, done = "Copied") =>
  navigator.clipboard.writeText(text).then(
    () => toast.success(done),
    () => toast.error("Your browser didn't allow copying"),
  );

export const CopyButton = ({
  text,
  look,
  className,
  children,
  ...props
}: {
  text: string;
  look?: "primary" | "plain" | "ghost";
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  children?: ReactNode;
}) => (
  <Button
    {...props}
    look={look}
    className={className}
    onClick={() => void copyText(text)}
  >
    <Copy aria-hidden />
    {children}
  </Button>
);
