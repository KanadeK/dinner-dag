import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { renderSchedule } from "../src/render.js";
import { schedulePlan } from "../src/schedule.js";
import { validatePlan } from "../src/validate.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const examplePath = join(root, "examples", "sunday-roast.json");
const demoDirectory = join(root, "dist", "demo");
const docsAssetDirectory = join(root, "docs", "assets");
const plan = validatePlan(JSON.parse(await readFile(examplePath, "utf8")));
const schedule = schedulePlan(plan);

await mkdir(demoDirectory, { recursive: true });
await mkdir(docsAssetDirectory, { recursive: true });
for (const format of ["text", "json", "svg", "html"]) {
  const extension = format === "text" ? "txt" : format;
  await writeFile(
    join(demoDirectory, `sunday-roast.${extension}`),
    renderSchedule(schedule, format).replace(/\n*$/, "\n"),
    "utf8",
  );
}
await writeFile(
  join(docsAssetDirectory, "sunday-roast.svg"),
  renderSchedule(schedule, "svg").replace(/\n*$/, "\n"),
  "utf8",
);

console.log(`Built four demo formats in ${demoDirectory}.`);
