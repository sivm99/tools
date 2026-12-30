import { join } from "node:path";

const MAX = 300;
const root = join(import.meta.dir, "..");
const EXEMPT = /\.gen\.ts$|\.test\.tsx?$/;

const files = Bun.spawnSync(
  [
    "git",
    "ls-files",
    "-co",
    "--exclude-standard",
    "apps/*.ts",
    "apps/*.tsx",
    "engine/*.rs",
  ],
  { cwd: root },
)
  .stdout.toString()
  .split("\n")
  .filter((f) => f.includes("/src/") && !EXEMPT.test(f));

const problems: string[] = [];
for (const path of files) {
  const file = Bun.file(join(root, path));
  if (!(await file.exists())) continue;
  const lines = (await file.text()).trimEnd().split("\n").length;
  if (lines > MAX)
    problems.push(`${path}: ${lines} lines (limit ${MAX}). Split it.`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.info(`✓ ${files.length} files, none over ${MAX} lines`);
