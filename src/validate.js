import { InputError } from "./errors.js";

const ID_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
const CLOCK_PATTERN = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
const PLAN_KEYS = new Set([
  "$schema",
  "schemaVersion",
  "name",
  "serveAt",
  "resources",
  "tasks",
]);
const RESOURCE_KEYS = new Set(["id", "label", "capacity"]);
const TASK_KEYS = new Set([
  "id",
  "dish",
  "label",
  "durationMinutes",
  "dependsOn",
  "resources",
  "maxWaitMinutes",
]);

export function validatePlan(input) {
  assertRecord(input, "plan");
  assertKnownKeys(input, PLAN_KEYS, "plan");

  if (input.schemaVersion !== "1.0") {
    throw new InputError("schemaVersion must be '1.0'");
  }

  const name = readString(input.name, "name", 120);
  if (typeof input.serveAt !== "string" || !CLOCK_PATTERN.test(input.serveAt)) {
    throw new InputError("serveAt must use 24-hour HH:MM format");
  }

  const resources = validateResources(input.resources);
  const resourceIds = new Set(resources.map((resource) => resource.id));
  const tasks = validateTasks(input.tasks);
  const taskIds = new Set(tasks.map((task) => task.id));

  for (const task of tasks) {
    for (const dependencyId of task.dependsOn) {
      if (!taskIds.has(dependencyId)) {
        throw new InputError(
          `task '${task.id}' depends on unknown task '${dependencyId}'`,
        );
      }
    }
    for (const resourceId of Object.keys(task.resources)) {
      if (!resourceIds.has(resourceId)) {
        throw new InputError(
          `task '${task.id}' uses unknown resource '${resourceId}'`,
        );
      }
    }
  }

  assertAcyclic(tasks);

  return {
    schemaVersion: "1.0",
    name,
    serveAt: input.serveAt,
    resources,
    tasks,
  };
}

function validateResources(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 100) {
    throw new InputError("resources must contain from 1 to 100 items");
  }

  const resources = input.map((resource, index) => {
    const path = `resources[${index}]`;
    assertRecord(resource, path);
    assertKnownKeys(resource, RESOURCE_KEYS, path);
    return {
      id: readId(resource.id, `${path}.id`),
      label: readString(resource.label, `${path}.label`, 80),
      capacity: readInteger(resource.capacity, `${path}.capacity`, 1, 100),
    };
  });
  assertUniqueIds(resources, "resources");
  return resources;
}

function validateTasks(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 500) {
    throw new InputError("tasks must contain from 1 to 500 items");
  }

  const tasks = input.map((task, index) => {
    const path = `tasks[${index}]`;
    assertRecord(task, path);
    assertKnownKeys(task, TASK_KEYS, path);
    const id = readId(task.id, `${path}.id`);
    return {
      id,
      dish: readString(task.dish, `task '${id}'.dish`, 80),
      label: readString(task.label, `task '${id}'.label`, 160),
      durationMinutes: readInteger(
        task.durationMinutes,
        `task '${id}'.durationMinutes`,
        1,
        1440,
      ),
      dependsOn: readIdArray(task.dependsOn ?? [], `task '${id}'.dependsOn`),
      resources: readDemands(task.resources ?? {}, `task '${id}'.resources`),
      maxWaitMinutes:
        task.maxWaitMinutes === undefined
          ? null
          : readInteger(
              task.maxWaitMinutes,
              `task '${id}'.maxWaitMinutes`,
              0,
              1440,
            ),
    };
  });
  assertUniqueIds(tasks, "tasks");
  return tasks;
}

function assertAcyclic(tasks) {
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const state = new Map();
  const path = [];

  function visit(taskId) {
    if (state.get(taskId) === "done") return;
    if (state.get(taskId) === "visiting") {
      const cycleStart = path.indexOf(taskId);
      const cycle = [...path.slice(cycleStart), taskId];
      throw new InputError(`tasks form a dependency cycle: ${cycle.join(" -> ")}`);
    }

    state.set(taskId, "visiting");
    path.push(taskId);
    for (const dependencyId of taskById.get(taskId).dependsOn) {
      visit(dependencyId);
    }
    path.pop();
    state.set(taskId, "done");
  }

  for (const task of tasks) visit(task.id);
}

function assertRecord(value, path) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new InputError(`${path} must be an object`);
  }
}

function assertKnownKeys(value, allowedKeys, path) {
  const unknownKey = Object.keys(value).find((key) => !allowedKeys.has(key));
  if (unknownKey) throw new InputError(`${path} contains unknown field '${unknownKey}'`);
}

function assertUniqueIds(items, path) {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.id)) throw new InputError(`${path} contains duplicate id '${item.id}'`);
    seen.add(item.id);
  }
}

function readString(value, path, maximumLength) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new InputError(`${path} must be a non-empty string`);
  }
  const normalized = value.trim();
  if (normalized.length > maximumLength) {
    throw new InputError(`${path} must contain at most ${maximumLength} characters`);
  }
  return normalized;
}

function readId(value, path) {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    throw new InputError(`${path} must match ${ID_PATTERN}`);
  }
  return value;
}

function readInteger(value, path, minimum, maximum) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new InputError(
      `${path} must be an integer from ${minimum} to ${maximum}`,
    );
  }
  return value;
}

function readIdArray(value, path) {
  if (!Array.isArray(value)) throw new InputError(`${path} must be an array`);
  const ids = value.map((id, index) => readId(id, `${path}[${index}]`));
  const duplicateId = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicateId) throw new InputError(`${path} contains duplicate id '${duplicateId}'`);
  return ids;
}

function readDemands(value, path) {
  assertRecord(value, path);
  return Object.fromEntries(
    Object.entries(value).map(([resourceId, demand]) => [
      readId(resourceId, `${path} key`),
      readInteger(demand, `${path}.${resourceId}`, 1, 100),
    ]),
  );
}
