import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const nodeModules = join(root, "node_modules");

function run(entry, args) {
  const executable = join(nodeModules, entry);
  if (!existsSync(executable)) {
    throw new Error(`Build tool not found: ${entry}`);
  }

  const result = spawnSync(process.execPath, [executable, ...args], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Apply pending schema changes only during a Vercel Production build.
// Preview and local builds never run database migrations.
if (process.env.VERCEL_ENV === "production") {
  run("prisma/build/index.js", ["migrate", "deploy"]);
}

run("prisma/build/index.js", ["generate"]);
run("next/dist/bin/next", ["build"]);
