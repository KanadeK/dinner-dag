# Spec: Dinner DAG v0.1.0

## Objective

Dinner DAG is a local command-line compiler for multi-dish cooking plans. Given
step durations, dependencies, resource requirements, and a target serve time,
it produces a feasible late-start schedule and explains contention and waiting
risk. The primary user is a technically comfortable home cook or recipe author
who currently builds this plan by hand.

## Tech Stack

- JavaScript ESM on Node.js 20 or newer; development is verified on Node
  24.18.0 and npm 11.16.0.
- Node standard library only at runtime and in development.
- Node's built-in `node:test` runner.
- npm package metadata and tarball distribution.
- GitHub Actions using official `actions/checkout` and `actions/setup-node`.

Official implementation references:

- Node test runner: <https://nodejs.org/docs/latest-v24.x/api/test.html>
- npm package fields: <https://docs.npmjs.com/cli/v11/configuring-npm/package-json/>
- npm tarballs: <https://docs.npmjs.com/cli/v11/commands/npm-pack/>
- setup-node: <https://github.com/actions/setup-node>

## Public Contract

Commands:

```text
dinner-dag check <plan.json>
dinner-dag plan <plan.json> [--serve-at HH:MM]
  [--format text|json|svg|html] [--output PATH]
dinner-dag --help
dinner-dag --version
```

Exit codes:

- `0`: command completed and the plan is valid/feasible.
- `2`: usage error or invalid external input.
- `3`: a valid model cannot be scheduled because a task exceeds resource
  capacity.
- `1`: unexpected runtime or filesystem failure; the original error is shown.

Input contract (`schema/dinner-dag.schema.json`):

- `schemaVersion`: exactly `1.0`.
- `name`: non-empty string.
- `serveAt`: local wall-clock `HH:MM`.
- `resources`: unique `{ id, label, capacity }` records.
- `tasks`: unique records with `id`, `dish`, `label`, positive integer
  `durationMinutes`, optional `dependsOn`, resource demand map, and optional
  non-negative `maxWaitMinutes`.
- Maximum input size: 1 MiB; maximum tasks: 500; maximum task duration: 1,440
  minutes. These checks exist only at the file/user-input boundary.

Output JSON uses `schemaVersion: "1.0"` and stable camelCase fields. Rendered
SVG/HTML must escape every user-provided string.

## Commands

```powershell
npm ci --ignore-scripts
npm test
npm run coverage
npm run lint
npm run smoke
npm run build
npm run package
npm run verify
```

`npm run verify` is the release gate. It runs lint, tests with coverage, the
real CLI smoke flow, demo generation/build, and `npm pack --dry-run`.

## Project Structure

```text
bin/                 executable entry point
src/                 validation, graph/scheduler, rendering, CLI orchestration
test/                unit, integration, and CLI end-to-end tests
schema/              versioned public JSON Schema
examples/            realistic inputs and generated outputs
docs/                research, architecture, ADRs, and repair playbook
scripts/             recurring lint, demo-build, and verification entry points
tasks/               implementation plan and completion checklist
.github/workflows/   CI quality gate
```

## Code Style

Use ESM, two-space indentation, semicolons, descriptive names, and small pure
functions. Validate once at the CLI/file boundary; trusted internal functions
do not repeat null checks.

```js
export function formatMinute(minute) {
  const day = Math.floor(minute / 1440);
  const clock = ((minute % 1440) + 1440) % 1440;
  const suffix = day === 0 ? "" : ` (${day > 0 ? "+" : ""}${day}d)`;
  return `${String(Math.floor(clock / 60)).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}${suffix}`;
}
```

## Scheduling Semantics

1. Validate IDs, limits, references, demands, and acyclicity.
2. Work backward from `serveAt` in reverse topological order.
3. For each task, use the earliest successor start as its deadline; terminal
   tasks use `serveAt`.
4. Find the latest whole-minute interval at or before that deadline where all
   demanded resource capacities remain available.
5. Prefer lower `maxWaitMinutes`, longer duration, then lexical ID when several
   tasks are ready. This makes output deterministic and favors time-sensitive
   work without claiming global optimality.
6. Record each earlier shift caused by occupied resources. Compute wait as the
   gap to the earliest successor, or to serving for terminal tasks; flag waits
   above `maxWaitMinutes`.

Because tasks can always be serialized, a valid acyclic model whose individual
demands fit capacity always has a schedule within the sum of task durations.

## Testing Strategy

- Unit: boundary validation, cycle detection, ordering, resource capacity,
  formatting, escaping, and wait findings.
- Integration: realistic meals produce deterministic feasible schedules and
  generated artifacts.
- E2E: invoke the packaged CLI for check/plan/help/error paths.
- Coverage: Node's built-in V8 coverage over `src/**/*.js`; no skipped tests.
- Package smoke: inspect the npm tarball and execute its installed binary from a
  temporary directory.

## Threat Model

- Trust boundary: local JSON plan path and all strings/numbers inside it.
- Assets: the user's filesystem and terminal/HTML viewer.
- Controls: size/task limits, schema validation, no shell interpolation, no
  network access, explicit output path only, HTML/SVG escaping, and no `eval`.
- Out of scope: secrets, accounts, remote services, authentication, and PII.

## Boundaries

- Always: test behavior first, keep output deterministic, escape rendered input,
  run `npm run verify` before release, and stage explicit paths only.
- Ask first: dependencies, network features, free-form recipe parsing, npm
  registry publication, or breaking the `1.0` input/output contract.
- Never: execute plan content, fetch user URLs, overwrite an input file, commit
  generated `dist/`, swallow errors, or claim optimality/professional food
  safety validation.

## Success Criteria

- A clone on Node 20+ passes `npm ci --ignore-scripts` and `npm run verify`.
- The Sunday-roast example visibly overlaps passive oven time with hands-on work
  while never exceeding declared capacities.
- Invalid references and dependency cycles fail with exit `2`; resource demand
  above capacity fails with exit `3`.
- Text, JSON, SVG, and HTML outputs are generated by the same schedule and are
  deterministic.
- The npm tarball contains only intended runtime, schema, examples, license, and
  documentation files; its installed binary completes a smoke plan.
- CI passes on Linux, macOS, and Windows for Node 20, 22, and 24.
- Git history contains only `KanadeK` as author/committer and no co-author lines.
- A public GitHub repository, immutable `v0.1.0` tag, and GitHub Release with
  the npm tarball exist and are verified online before Gmail is sent.

## Open Questions

None blocking v0.1.0. Post-release adapters and optimizer changes require a new
spec because they alter public behavior or scope.
