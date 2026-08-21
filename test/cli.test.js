import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const cliPath = fileURLToPath(new URL("../bin/dinner-dag.js", import.meta.url));
const fixturePath = fileURLToPath(
  new URL("../examples/weeknight-stir-fry.json", import.meta.url),
);

test("prints help and package version", async () => {
  const help = await runCli(["--help"]);
  const version = await runCli(["--version"]);

  assert.equal(help.code, 0);
  assert.match(help.stdout, /dinner-dag plan <plan\.json>/);
  assert.equal(help.stderr, "");
  assert.deepEqual(version, { code: 0, stdout: "0.1.0\n", stderr: "" });
});

test("checks a real plan and renders JSON to stdout", async () => {
  const checked = await runCli(["check", fixturePath]);
  const planned = await runCli(["plan", fixturePath, "--format", "json"]);

  assert.equal(checked.code, 0);
  assert.match(checked.stdout, /OK Weeknight tofu stir-fry: 6 tasks, serve at 18:30/);
  assert.equal(checked.stderr, "");

  assert.equal(planned.code, 0);
  const output = JSON.parse(planned.stdout);
  assert.equal(output.name, "Weeknight tofu stir-fry");
  assert.equal(output.tasks.length, 6);
});

test("writes self-contained output only to an explicit different path", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "dinner-dag-cli-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const outputPath = join(directory, "timeline.html");

  const result = await runCli([
    "plan",
    fixturePath,
    "--format",
    "html",
    "--output",
    outputPath,
  ]);

  assert.equal(result.code, 0);
  assert.match(result.stdout, /Wrote html schedule to/);
  assert.match(await readFile(outputPath, "utf8"), /^<!doctype html>/);

  const refused = await runCli([
    "plan",
    fixturePath,
    "--output",
    fixturePath,
  ]);
  assert.equal(refused.code, 2);
  assert.match(refused.stderr, /output path must not overwrite the input plan/);
});

test("maps invalid external input and impossible capacity to stable exit codes", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "dinner-dag-errors-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const invalidPath = join(directory, "invalid.json");
  const impossiblePath = join(directory, "impossible.json");
  await writeFile(invalidPath, "{not-json", "utf8");
  await writeFile(
    impossiblePath,
    JSON.stringify({
      schemaVersion: "1.0",
      name: "Impossible",
      serveAt: "12:00",
      resources: [{ id: "oven", label: "Oven", capacity: 1 }],
      tasks: [
        {
          id: "two-trays",
          dish: "Biscuits",
          label: "Bake two trays",
          durationMinutes: 10,
          resources: { oven: 2 }
        }
      ]
    }),
    "utf8",
  );

  const invalid = await runCli(["check", invalidPath]);
  const impossible = await runCli(["check", impossiblePath]);

  assert.equal(invalid.code, 2);
  assert.match(invalid.stderr, /could not parse .* as JSON/);
  assert.equal(impossible.code, 3);
  assert.match(impossible.stderr, /needs 2 of resource 'oven', but capacity is 1/);
});

test("rejects unknown commands and missing option values as usage errors", async () => {
  const unknown = await runCli(["cook", fixturePath]);
  const missingValue = await runCli(["plan", fixturePath, "--format"]);

  assert.equal(unknown.code, 2);
  assert.match(unknown.stderr, /unknown command 'cook'/);
  assert.equal(missingValue.code, 2);
  assert.match(missingValue.stderr, /--format requires a value/);
});

function runCli(args) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [cliPath, ...args],
      { encoding: "utf8", windowsHide: true },
      (error, stdout, stderr) => {
        resolve({ code: error?.code ?? 0, stdout, stderr });
      },
    );
  });
}
