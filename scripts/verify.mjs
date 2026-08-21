import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const npmCli = process.env.npm_execpath;
const steps = ["lint", "coverage", "smoke", "build", "package", "audit"];

for (const step of steps) {
  console.log(`\n==> npm run ${step}`);
  await run(["run", step]);
}
console.log("\n==> npm pack --dry-run");
await run(["pack", "--dry-run", "--json", "--ignore-scripts"]);
console.log("\nRelease verification passed.");

function run(args) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      [npmCli, ...args],
      { cwd: root, windowsHide: true },
      (error) => {
        if (error) reject(error);
        else resolve();
      },
    );
    child.stdout.pipe(process.stdout);
    child.stderr.pipe(process.stderr);
  });
}
