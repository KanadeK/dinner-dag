import { InputError, SchedulingError } from "./errors.js";

const CLOCK_PATTERN = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;

export function schedulePlan(plan, options = {}) {
  const serveAt = options.serveAt ?? plan.serveAt;
  const serveMinute = parseClock(serveAt);
  const resourceById = new Map(
    plan.resources.map((resource) => [resource.id, resource]),
  );

  assertDemandsFit(plan.tasks, resourceById);

  const taskById = new Map(plan.tasks.map((task) => [task.id, task]));
  const successorsById = new Map(plan.tasks.map((task) => [task.id, []]));
  for (const task of plan.tasks) {
    for (const dependencyId of task.dependsOn) {
      successorsById.get(dependencyId).push(task.id);
    }
  }

  const remainingSuccessors = new Map(
    plan.tasks.map((task) => [task.id, successorsById.get(task.id).length]),
  );
  const ready = plan.tasks.filter((task) => remainingSuccessors.get(task.id) === 0);
  const horizon = plan.tasks.reduce((sum, task) => sum + task.durationMinutes, 0);
  const horizonStart = serveMinute - horizon;
  const occupancy = new Map(
    plan.resources.map((resource) => [resource.id, new Uint8Array(horizon)]),
  );
  const scheduledById = new Map();

  while (ready.length > 0) {
    ready.sort(compareReadyTasks);
    const task = ready.shift();
    const successorStarts = successorsById
      .get(task.id)
      .map((successorId) => scheduledById.get(successorId).startMinute);
    const deadlineMinute =
      successorStarts.length === 0 ? serveMinute : Math.min(...successorStarts);
    const latestStart = deadlineMinute - task.durationMinutes;
    const blockedByResources = new Set();
    let startMinute = latestStart;

    while (startMinute >= horizonStart) {
      const conflicts = findConflicts(
        task,
        startMinute,
        horizonStart,
        resourceById,
        occupancy,
      );
      if (conflicts.length === 0) break;
      for (const resourceId of conflicts) blockedByResources.add(resourceId);
      startMinute -= 1;
    }

    if (startMinute < horizonStart) {
      throw new Error(`scheduler invariant failed while placing task '${task.id}'`);
    }

    reserve(task, startMinute, horizonStart, occupancy);
    const endMinute = startMinute + task.durationMinutes;
    const waitMinutes = deadlineMinute - endMinute;
    scheduledById.set(task.id, {
      ...task,
      dependsOn: [...task.dependsOn],
      resources: { ...task.resources },
      deadlineMinute,
      startMinute,
      endMinute,
      waitMinutes,
      shiftMinutes: latestStart - startMinute,
      blockedByResources: [...blockedByResources].sort(compareIds),
    });

    for (const dependencyId of task.dependsOn) {
      const remaining = remainingSuccessors.get(dependencyId) - 1;
      remainingSuccessors.set(dependencyId, remaining);
      if (remaining === 0) ready.push(taskById.get(dependencyId));
    }
  }

  const tasks = [...scheduledById.values()].sort(
    (left, right) =>
      left.startMinute - right.startMinute ||
      left.endMinute - right.endMinute ||
      compareIds(left.id, right.id),
  );
  const startMinute = Math.min(...tasks.map((task) => task.startMinute));
  const findings = tasks
    .filter(
      (task) =>
        task.maxWaitMinutes !== null && task.waitMinutes > task.maxWaitMinutes,
    )
    .map((task) => ({
      code: "WAIT_EXCEEDED",
      taskId: task.id,
      waitMinutes: task.waitMinutes,
      maxWaitMinutes: task.maxWaitMinutes,
      message: `${task.label} waits ${task.waitMinutes} min; declared maximum is ${task.maxWaitMinutes} min`,
    }));

  return {
    schemaVersion: "1.0",
    name: plan.name,
    serveAt,
    serveMinute,
    startMinute,
    resources: plan.resources.map((resource) => ({ ...resource })),
    tasks,
    findings,
    stats: {
      elapsedMinutes: serveMinute - startMinute,
      taskMinutes: horizon,
      parallelMinutesSaved: Math.max(0, horizon - (serveMinute - startMinute)),
      maximumConcurrentTasks: maximumConcurrency(tasks),
    },
  };
}

export function parseClock(value) {
  if (typeof value !== "string" || !CLOCK_PATTERN.test(value)) {
    throw new InputError("serveAt must use 24-hour HH:MM format");
  }
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function assertDemandsFit(tasks, resourceById) {
  for (const task of tasks) {
    for (const [resourceId, demand] of Object.entries(task.resources)) {
      const capacity = resourceById.get(resourceId).capacity;
      if (demand > capacity) {
        throw new SchedulingError(
          `task '${task.id}' needs ${demand} of resource '${resourceId}', but capacity is ${capacity}`,
        );
      }
    }
  }
}

function compareReadyTasks(left, right) {
  const leftWait = left.maxWaitMinutes ?? Number.POSITIVE_INFINITY;
  const rightWait = right.maxWaitMinutes ?? Number.POSITIVE_INFINITY;
  return (
    leftWait - rightWait ||
    right.durationMinutes - left.durationMinutes ||
    compareIds(left.id, right.id)
  );
}

function findConflicts(
  task,
  startMinute,
  horizonStart,
  resourceById,
  occupancy,
) {
  const conflicts = [];
  for (const [resourceId, demand] of Object.entries(task.resources)) {
    const usage = occupancy.get(resourceId);
    const capacity = resourceById.get(resourceId).capacity;
    for (
      let minute = startMinute;
      minute < startMinute + task.durationMinutes;
      minute += 1
    ) {
      if (usage[minute - horizonStart] + demand > capacity) {
        conflicts.push(resourceId);
        break;
      }
    }
  }
  return conflicts;
}

function reserve(task, startMinute, horizonStart, occupancy) {
  for (const [resourceId, demand] of Object.entries(task.resources)) {
    const usage = occupancy.get(resourceId);
    for (
      let minute = startMinute;
      minute < startMinute + task.durationMinutes;
      minute += 1
    ) {
      usage[minute - horizonStart] += demand;
    }
  }
}

function maximumConcurrency(tasks) {
  const changes = new Map();
  for (const task of tasks) {
    changes.set(task.startMinute, (changes.get(task.startMinute) ?? 0) + 1);
    changes.set(task.endMinute, (changes.get(task.endMinute) ?? 0) - 1);
  }

  let concurrent = 0;
  let maximum = 0;
  for (const minute of [...changes.keys()].sort((left, right) => left - right)) {
    concurrent += changes.get(minute);
    maximum = Math.max(maximum, concurrent);
  }
  return maximum;
}

function compareIds(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}
