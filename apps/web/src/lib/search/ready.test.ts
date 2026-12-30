import { expect, test } from "bun:test";

import { findTool } from "@/lib/catalog";

import { READY, sizeJob } from "./ready";

type Validate = (raw: Record<string, unknown>) => Record<string, unknown>;

/** What the page's own route makes of these settings: anything invalid comes back as its default. */
async function settle(path: string, search: Record<string, unknown>) {
  const file = path.slice(1).replace("/", ".");
  const { Route } = await import(`@/routes/${file}.tsx`);
  return (Route.options.validateSearch as Validate)(search);
}

test("every ready-made link opens a real tool with settings its page accepts", async () => {
  for (const { title, path, search } of READY) {
    expect(findTool(path)?.path, title).toBe(path);
    expect(await settle(path, search), title).toMatchObject(search);
  }
});

test("no two ready-made links are the same", () => {
  expect(new Set(READY.map((r) => r.id)).size).toBe(READY.length);
});

test("a size in the words becomes a job of that size", async () => {
  const job = sizeJob("photo under 150kb");
  expect(job?.search).toEqual({ by: "size", targetKb: 150 });
  expect(await settle(job!.path, job!.search)).toMatchObject(job!.search);
  expect(sizeJob("make it 1.5 MB")?.search).toEqual({
    by: "size",
    targetKb: 1500,
  });
  expect(sizeJob("pdf under 200 kb")).toBeNull();
  expect(sizeJob("900 mb")).toBeNull();
  expect(sizeJob("merge")).toBeNull();
});

test("every link to an exact size also turns that mode on", () => {
  for (const { search } of READY.filter((r) => "targetKb" in r.search))
    expect(search.by).toBe("size");
});
