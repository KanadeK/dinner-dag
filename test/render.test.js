import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { InputError } from "../src/errors.js";
import { formatMinute, renderSchedule } from "../src/render.js";
import { schedulePlan } from "../src/schedule.js";
import { validatePlan } from "../src/validate.js";

const fixtureUrl = new URL("../examples/weeknight-stir-fry.json", import.meta.url);
const fixture = validatePlan(JSON.parse(await readFile(fixtureUrl, "utf8")));
const schedule = schedulePlan(fixture);

test("renders a readable chronological text run sheet", () => {
  const output = renderSchedule(schedule, "text");

  assert.match(output, /Dinner DAG: Weeknight tofu stir-fry/);
  assert.match(output, /Serve at 18:30/);
  assert.match(output, /Stir-fry tofu and vegetables/);
  assert.match(output, /Parallel time saved: \d+ min/);
  assert.ok(output.endsWith("\n"));
});

test("renders a machine-readable copy of the same schedule", () => {
  const output = JSON.parse(renderSchedule(schedule, "json"));

  assert.equal(output.serveMinute, schedule.serveMinute);
  assert.deepEqual(
    output.tasks.map((task) => task.id),
    schedule.tasks.map((task) => task.id),
  );
});

test("renders self-contained SVG and HTML with escaped external strings", () => {
  const hostilePlan = validatePlan({
    schemaVersion: "1.0",
    name: "Dinner <night> & friends",
    serveAt: "20:00",
    resources: [{ id: "cook", label: "Cook & host", capacity: 1 }],
    tasks: [
      {
        id: "garnish",
        dish: "Starter <raw>",
        label: "<script>alert(1)</script> & garnish",
        durationMinutes: 5,
        resources: { cook: 1 }
      }
    ]
  });
  const hostileSchedule = schedulePlan(hostilePlan);
  const svg = renderSchedule(hostileSchedule, "svg");
  const html = renderSchedule(hostileSchedule, "html");

  assert.match(svg, /^<svg /);
  assert.match(svg, /Dinner &lt;night&gt; &amp; friends/);
  assert.match(svg, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; garnish/);
  assert.doesNotMatch(svg, /<script>/);

  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<table>/);
  assert.match(html, /Starter &lt;raw&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("formats clock minutes across midnight without a date dependency", () => {
  assert.equal(formatMinute(-10), "23:50 (-1d)");
  assert.equal(formatMinute(60), "01:00");
  assert.equal(formatMinute(1500), "01:00 (+1d)");
});

test("rejects unsupported output formats", () => {
  assert.throws(
    () => renderSchedule(schedule, "pdf"),
    new InputError("format must be one of: text, json, svg, html"),
  );
});
