import type { PdfTool } from "$/lib/tools/pdf";
import { useMutation } from "@tanstack/react-query";

import { type Meta, runTool, type ToolResult } from "@/lib/api";
import { type Pool, useFiles } from "@/stores/files-store";

type Secrets = { newPassword?: string };

/**
 * Running a PDF tool. A result belongs to the files and settings it was made from:
 * change any of them and it is gone, change them back and it is there again.
 */
export function usePdfJob<M = Meta>(
  tool: PdfTool,
  options: object,
  {
    many = false,
    pool = "pdf",
    secrets,
  }: { many?: boolean; pool?: Pool; secrets?: Secrets } = {},
) {
  const all = useFiles((s) => s[pool]);
  const items = many ? all : all.slice(0, 1);
  const path = `/pdf/${tool}`;
  const key = JSON.stringify([
    items.map(({ id, password }) => [id, password]),
    options,
    secrets,
  ]);
  const { mutate, variables, data, error, isPending, reset } = useMutation({
    mutationFn: (_key: string) =>
      runTool<M>(path, {
        files: items.map(({ file }) => file),
        options,
        secrets: {
          ...secrets,
          passwords: items.map(({ password }) => password ?? null),
        },
      }),
  });
  const isCurrent = variables === key;
  return {
    path,
    items,
    result: isCurrent ? data : undefined,
    error: isCurrent ? error : null,
    busy: isCurrent && isPending,
    run: () => mutate(key),
    reset,
  };
}
export type PdfJob = Pick<
  ReturnType<typeof usePdfJob>,
  "path" | "items" | "error" | "busy" | "run"
> & { result: ToolResult<unknown> | undefined };
