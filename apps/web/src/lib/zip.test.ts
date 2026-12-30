import { expect, test } from "bun:test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { zip } from "./zip";

test("unzip accepts the archive and gives every file back", async () => {
  const dir = await mkdtemp(join(tmpdir(), "zip-"));
  const file = await zip(
    [
      new File(["one"], "a.txt"),
      new File(["two"], "a.txt"),
      new File(["तीन"], "नाम.txt"),
    ],
    "all.zip",
  );
  await Bun.write(join(dir, "all.zip"), file);
  const check = Bun.spawnSync(["unzip", "-t", join(dir, "all.zip")]);
  expect(check.exitCode).toBe(0);
  const second = Bun.spawnSync([
    "unzip",
    "-p",
    join(dir, "all.zip"),
    "a-2.txt",
  ]);
  expect(second.stdout.toString()).toBe("two");
});
