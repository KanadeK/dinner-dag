import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { SchedulingError } from "../src/errors.js";
import { schedulePlan } from "../src/schedule.js";
import { validatePlan } from "../src/validate.js";

const fixtureUrl = new URL("../examples/sunday-roast.json", import.meta.url);
const fixture = validatePlan(JSON.parse(await readFile(fixtureUrl, "utf8")));

test("schedules dependencies backward from serving time", () => {
  const schedule = schedulePlan(fixture);
  const tasks = new Map(schedule.tasks.map((task) => [task.id, task]));

  assert.equal(schedule.serveMinute, 19 * 60);
  assert.equal(tasks.get("plate-dinner").endMinute, schedule.serveMinute);
  for (const task of fixture.tasks) {
    for (const dependencyId of task.dependsOn) {
      assert.ok(
        tasks.get(dependencyId).endMinute <= tasks.get(task.id).startMinute,
        `${dependencyId} must finish before ${task.id}`,
      );
    }
  }
});

test("overlaps passive work without exceeding resource capacities", () => {
  const schedule = schedulePlan(fixture);
  const roast = schedule.tasks.find((task) => task.id === "roast-chicken");
  const potatoPrep = schedule.tasks.find((task) => task.id === "prep-potatoes");

  assert.ok(intervalsOverlap(roast, potatoPrep));
  assertCapacities(schedule);
  assert.ok(schedule.stats.parallelMinutesSaved > 0);
});

test("prioritizes time-sensitive ready tasks and explains resource shifts", () => {
  const plan = validatePlan({
    schemaVersion: "1.0",
    name: "Two finishing touches",
    serveAt: "12:00",
    resources: [{ id: "cook", label: "Cook", capacity: 1 }],
    tasks: [
      {
        id: "crisp-garnish",
        dish: "Garnish",
        label: "Crisp garnish",
        durationMinutes: 10,
        resources: { cook: 1 },
        maxWaitMinutes: 0
      },
      {
        id: "warm-plates",
        dish: "Service",
        label: "Warm plates",
        durationMinutes: 10,
        resources: { cook: 1 },
        maxWaitMinutes: 5
      }
    ]
  });

  const schedule = schedulePlan(plan);
  const garnish = schedule.tasks.find((task) => task.id === "crisp-garnish");
  const plates = schedule.tasks.find((task) => task.id === "warm-plates");

  assert.equal(garnish.waitMinutes, 0);
  assert.equal(plates.waitMinutes, 10);
  assert.equal(plates.shiftMinutes, 10);
  assert.deepEqual(plates.blockedByResources, ["cook"]);
  assert.deepEqual(schedule.findings, [
    {
      code: "WAIT_EXCEEDED",
      taskId: "warm-plates",
      waitMinutes: 10,
      maxWaitMinutes: 5,
      message: "Warm plates waits 10 min; declared maximum is 5 min"
    }
  ]);
});

test("rejects a task whose demand exceeds resource capacity", () => {
  const plan = validatePlan({
    schemaVersion: "1.0",
    name: "Impossible oven load",
    serveAt: "12:00",
    resources: [{ id: "oven", label: "Oven shelf", capacity: 1 }],
    tasks: [
      {
        id: "bake-two-trays",
        dish: "Biscuits",
        label: "Bake two trays",
        durationMinutes: 12,
        resources: { oven: 2 }
      }
    ]
  });

  assert.throws(
    () => schedulePlan(plan),
    new SchedulingError(
      "task 'bake-two-trays' needs 2 of resource 'oven', but capacity is 1",
    ),
  );
});

test("produces deterministic schedules without mutating the plan", () => {
  const before = structuredClone(fixture);
  const first = schedulePlan(fixture);
  const second = schedulePlan(fixture);

  assert.deepEqual(second, first);
  assert.deepEqual(fixture, before);
});

function intervalsOverlap(left, right) {
  return left.startMinute < right.endMinute && right.startMinute < left.endMinute;
}

function assertCapacities(schedule) {
  for (const resource of schedule.resources) {
    for (let minute = schedule.startMinute; minute < schedule.serveMinute; minute += 1) {
      const usage = schedule.tasks
        .filter((task) => task.startMinute <= minute && minute < task.endMinute)
        .reduce((sum, task) => sum + (task.resources[resource.id] ?? 0), 0);
      assert.ok(
        usage <= resource.capacity,
        `${resource.id} uses ${usage}/${resource.capacity} at minute ${minute}`,
      );
    }
  }
}
