import { create } from "zustand";

export type FileItem = {
  id: string;
  file: File;
  /** Only ever in memory: never in the URL, never stored. */
  password?: string;
};
/** Tools of one kind share their files, so a PDF stays loaded from "compress" to "split". */
export type Pool = "pdf" | "image" | "svg" | "qr" | "scan";

const toItem = (file: File): FileItem => ({ id: crypto.randomUUID(), file });

type FilesState = Record<Pool, FileItem[]> & {
  add: (pool: Pool, files: File[], max: number) => void;
  set: (pool: Pool, items: FileItem[]) => void;
  replace: (pool: Pool, files: File[]) => void;
  remove: (pool: Pool, id: string) => void;
  move: (pool: Pool, id: string, to: number) => void;
  setPassword: (pool: Pool, id: string, password: string) => void;
};

export const useFiles = create<FilesState>()((set) => ({
  pdf: [],
  image: [],
  svg: [],
  qr: [],
  scan: [],
  add: (pool, files, max) =>
    set((s) => ({
      [pool]:
        max === 1
          ? files.slice(0, 1).map(toItem)
          : [...s[pool], ...files.map(toItem)].slice(0, max),
    })),
  set: (pool, items) => set({ [pool]: items }),
  replace: (pool, files) => set({ [pool]: files.map(toItem) }),
  remove: (pool, id) =>
    set((s) => ({ [pool]: s[pool].filter((item) => item.id !== id) })),
  move: (pool, id, to) =>
    set((s) => {
      const item = s[pool].find((i) => i.id === id);
      if (!item) return s;
      const rest = s[pool].filter((i) => i !== item);
      return { [pool]: rest.toSpliced(to, 0, item) };
    }),
  setPassword: (pool, id, password) =>
    set((s) => ({
      [pool]: s[pool].map((i) => (i.id === id ? { ...i, password } : i)),
    })),
}));
