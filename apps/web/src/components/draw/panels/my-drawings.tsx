import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Users } from "lucide-react";

import { plural } from "@/lib/utils";

import { flush, openMine, startNew } from "../store/files";
import { type DrawFile, useDraw } from "../store/state";
import { forgetFile, storedFiles } from "../store/storage";
import { closeAround } from "./popover";

const KEY = ["draw", "mine"];
const day = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
});

const sizeOf = ({ drawing: { blocks, shapes } }: DrawFile) =>
  plural(blocks.length + shapes.length, "thing");

/** The drawings kept in this browser. */
export function MyDrawings() {
  const client = useQueryClient();
  const current = useDraw((s) => s.file.key);
  const { data: files = [] } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      await flush();
      return storedFiles();
    },
    staleTime: 0,
    networkMode: "always",
  });
  const forget = useMutation({
    networkMode: "always",
    mutationFn: async (key: string) => {
      if (key === current) startNew();
      await forgetFile(key);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
  if (files.length === 0) return null;
  return (
    <ul
      aria-label="My drawings"
      className="max-h-56 overflow-y-auto overscroll-contain"
    >
      {files.map((file) => {
        const title = file.drawing.title || "Untitled drawing";
        return (
          <li key={file.key} className="flex items-center">
            <button
              type="button"
              aria-current={file.key === current}
              className="draw-row min-w-0 flex-1"
              onClick={(e) => {
                closeAround(e.currentTarget);
                if (file.key !== current) openMine(file);
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-5">{title}</span>
                <span className="block text-xs text-muted">
                  {day.format(file.at)}, {sizeOf(file)}
                </span>
              </span>
              {file.saved?.live && <Users aria-label="Drawn together" />}
            </button>
            <button
              type="button"
              aria-label={`Delete ${title}`}
              title="Delete"
              className="draw-tool"
              onClick={() => {
                if (window.confirm(`Delete “${title}” from this browser?`))
                  forget.mutate(file.key);
              }}
            >
              <Trash2 />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
