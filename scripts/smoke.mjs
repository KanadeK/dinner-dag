import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const cliPath = join(root, "bin", "dinner-dag.js");
const directory = await mkdtemp(join(tmpdir(), "dinner-dag-smoke-"));
const signatures = {
  text: "Dinner DAG:",
  json: "{",
  svg: "<svg ",
  html: "<!doctype html>",
};

try {
  for (const example of ["sunday-roast", "weeknight-stir-fry"]) {
    const inputPath = join(root, "examples", `${example}.json`);
    await run(["check", inputPath]);
    for (const [format, signature] of Object.entries(signatures)) {
      const extension = format === "text" ? "txt" : format;
      const outputPath = join(directory, `${example}.${extension}`);
      await run([
        "plan",
        inputPath,
        "--format",
        format,
        "--output",
        outputPath,
      ]);
      const output = await readFile(outputPath, "utf8");
      if (!output.startsWith(signature)) {
        throw new Error(`${example} ${format} output has an unexpected signature`);
      }
      if (format === "json") JSON.parse(output);
    }
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}

console.log("Smoke passed for both examples and all four output formats.");

function run(args) {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [cliPath, ...args],
      { encoding: "utf8", windowsHide: true },
      (error, stdout, stderr) => {
        if (error) reject(new Error(`${stderr || stdout || error.message}`.trim()));
        else resolve(stdout);
      },
    );
  });
}
