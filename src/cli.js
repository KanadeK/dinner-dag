import { readFile, stat, writeFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";

import { InputError } from "./errors.js";
import { renderSchedule } from "./render.js";
import { schedulePlan } from "./schedule.js";
import { validatePlan } from "./validate.js";

const MAX_INPUT_BYTES = 1024 * 1024;
const HELP = `Dinner DAG compiles multi-dish steps into a conflict-aware timeline.

Usage:
  dinner-dag check <plan.json>
  dinner-dag plan <plan.json> [--serve-at HH:MM]
    [--format text|json|svg|html] [--output PATH]
  dinner-dag --help
  dinner-dag --version

Exit codes:
  0  success
  1  filesystem or unexpected runtime failure
  2  usage or input validation failure
  3  resource capacity makes the plan impossible
`;

export async function main(
  args,
  io = { stdout: process.stdout, stderr: process.stderr, cwd: process.cwd() },
) {
  try {
    return await run(args, io);
  } catch (error) {
    io.stderr.write(`Dinner DAG: ${error.message}\n`);
    return error.exitCode ?? 1;
  }
}

async function run(args, io) {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    io.stdout.write(HELP);
    return 0;
  }
  if (args[0] === "--version" || args[0] === "-v") {
    io.stdout.write(`${await readVersion()}\n`);
    return 0;
  }

  const command = args[0];
  if (command === "check") return checkCommand(args, io);
  if (command === "plan") return planCommand(args, io);
  throw new InputError(`unknown command '${command}'`);
}

async function checkCommand(args, io) {
  if (args.length !== 2) {
    throw new InputError("check requires exactly one <plan.json> path");
  }
  const { plan } = await loadPlan(args[1], io.cwd);
  const schedule = schedulePlan(plan);
  io.stdout.write(
    `OK ${schedule.name}: ${schedule.tasks.length} tasks, serve at ${schedule.serveAt}\n`,
  );
  return 0;
}

async function planCommand(args, io) {
  if (args.length < 2 || args[1].startsWith("--")) {
    throw new InputError("plan requires a <plan.json> path");
  }
  const options = parsePlanOptions(args.slice(2));
  const { plan, inputPath } = await loadPlan(args[1], io.cwd);
  const schedule = schedulePlan(plan, { serveAt: options.serveAt });
  const output = renderSchedule(schedule, options.format);

  if (options.output === null) {
    io.stdout.write(output);
    return 0;
  }

  const outputPath = absolutePath(options.output, io.cwd);
  if (samePath(inputPath, outputPath)) {
    throw new InputError("output path must not overwrite the input plan");
  }
  await writeFile(outputPath, output, "utf8");
  io.stdout.write(`Wrote ${options.format} schedule to ${outputPath}\n`);
  return 0;
}

function parsePlanOptions(args) {
  const options = { serveAt: undefined, format: "text", output: null };
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    if (!["--serve-at", "--format", "--output"].includes(option)) {
      throw new InputError(`unknown option '${option}'`);
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new InputError(`${option} requires a value`);
    }
    if (option === "--serve-at") options.serveAt = value;
    if (option === "--format") options.format = value;
    if (option === "--output") options.output = value;
    index += 1;
  }
  return options;
}

async function loadPlan(path, cwd) {
  const inputPath = absolutePath(path, cwd);
  const metadata = await stat(inputPath);
  if (metadata.size > MAX_INPUT_BYTES) {
    throw new InputError("input plan must not exceed 1 MiB");
  }
  const source = await readFile(inputPath, "utf8");
  let input;
  try {
    input = JSON.parse(source);
  } catch (error) {
    throw new InputError(`could not parse '${inputPath}' as JSON: ${error.message}`);
  }
  return { plan: validatePlan(input), inputPath };
}

async function readVersion() {
  const packageUrl = new URL("../package.json", import.meta.url);
  return JSON.parse(await readFile(packageUrl, "utf8")).version;
}

function absolutePath(path, cwd) {
  return isAbsolute(path) ? resolve(path) : resolve(cwd, path);
}

function samePath(left, right) {
  if (process.platform === "win32") return left.toLowerCase() === right.toLowerCase();
  return left === right;
}
