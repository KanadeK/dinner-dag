import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { InputError } from "../src/errors.js";
import { validatePlan } from "../src/validate.js";

const fixtureUrl = new URL("../examples/sunday-roast.json", import.meta.url);
const fixture = JSON.parse(await readFile(fixtureUrl, "utf8"));

test("accepts and normalizes a valid dinner plan", () => {
  const plan = validatePlan(fixture);

  assert.equal(plan.schemaVersion, "1.0");
  assert.equal(plan.name, "Sunday roast for four");
  assert.equal(plan.tasks.length, 11);
  assert.deepEqual(plan.tasks[0].dependsOn, []);
  assert.deepEqual(plan.tasks[0].resources, { cook: 1 });
});

test("rejects duplicate resource and task identifiers", () => {
  const duplicateResource = structuredClone(fixture);
  duplicateResource.resources.push(structuredClone(duplicateResource.resources[0]));
  assert.throws(
    () => validatePlan(duplicateResource),
    new InputError("resources contains duplicate id 'cook'"),
  );

  const duplicateTask = structuredClone(fixture);
  duplicateTask.tasks.push(structuredClone(duplicateTask.tasks[0]));
  assert.throws(
    () => validatePlan(duplicateTask),
    new InputError("tasks contains duplicate id 'preheat-oven'"),
  );
});

test("rejects unknown dependency and resource references", () => {
  const unknownDependency = structuredClone(fixture);
  unknownDependency.tasks[0].dependsOn = ["missing-step"];
  assert.throws(
    () => validatePlan(unknownDependency),
    new InputError("task 'preheat-oven' depends on unknown task 'missing-step'"),
  );

  const unknownResource = structuredClone(fixture);
  unknownResource.tasks[0].resources = { "sous-chef": 1 };
  assert.throws(
    () => validatePlan(unknownResource),
    new InputError("task 'preheat-oven' uses unknown resource 'sous-chef'"),
  );
});

test("rejects dependency cycles with a useful path", () => {
  const cyclic = structuredClone(fixture);
  cyclic.tasks[0].dependsOn = ["season-chicken"];
  cyclic.tasks[1].dependsOn = ["preheat-oven"];

  assert.throws(
    () => validatePlan(cyclic),
    new InputError(
      "tasks form a dependency cycle: preheat-oven -> season-chicken -> preheat-oven",
    ),
  );
});

test("rejects unsupported versions, invalid clocks, and unsafe sizes", () => {
  const wrongVersion = structuredClone(fixture);
  wrongVersion.schemaVersion = "2.0";
  assert.throws(
    () => validatePlan(wrongVersion),
    new InputError("schemaVersion must be '1.0'"),
  );

  const invalidClock = structuredClone(fixture);
  invalidClock.serveAt = "25:00";
  assert.throws(
    () => validatePlan(invalidClock),
    new InputError("serveAt must use 24-hour HH:MM format"),
  );

  const tooLong = structuredClone(fixture);
  tooLong.tasks[0].durationMinutes = 1441;
  assert.throws(
    () => validatePlan(tooLong),
    new InputError("task 'preheat-oven'.durationMinutes must be an integer from 1 to 1440"),
  );
});

test("does not mutate external input while applying optional defaults", () => {
  const raw = structuredClone(fixture);
  delete raw.tasks[0].dependsOn;
  const before = structuredClone(raw);

  const plan = validatePlan(raw);

  assert.deepEqual(raw, before);
  assert.deepEqual(plan.tasks[0].dependsOn, []);
});
