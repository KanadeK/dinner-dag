# Dinner DAG v0.1.0 Tasks

## Task 1: Contract fixtures

**Acceptance criteria:**

- [ ] Public schema represents resources, tasks, dependencies, waits, and serve time.
- [ ] Two realistic examples are valid external inputs.

**Verification:** `node --test test/validate.test.js`

**Dependencies:** None

**Files:** `package.json`, `schema/`, `examples/`, `test/validate.test.js`

## Task 2: Boundary validation

**Acceptance criteria:**

- [ ] Valid input is normalized once.
- [ ] Duplicates, missing references, cycles, limits, and over-capacity demand have stable errors.

**Verification:** `node --test test/validate.test.js`

**Dependencies:** Task 1

**Files:** `src/errors.js`, `src/validate.js`, `test/validate.test.js`

## Task 3: Deterministic scheduling

**Acceptance criteria:**

- [ ] Dependencies and capacities are respected.
- [ ] Ready-step priority and resource shifts are deterministic and explained.
- [ ] Excess waits are reported.

**Verification:** `node --test test/schedule.test.js`

**Dependencies:** Task 2

**Files:** `src/schedule.js`, `test/schedule.test.js`

## Task 4: Renderers

**Acceptance criteria:**

- [ ] Text, JSON, SVG, and HTML represent the same plan.
- [ ] External strings cannot inject markup.

**Verification:** `node --test test/render.test.js`

**Dependencies:** Task 3

**Files:** `src/render.js`, `test/render.test.js`

## Task 5: CLI flow

**Acceptance criteria:**

- [ ] `check`, `plan`, help, version, output, and documented exit codes work.
- [ ] CLI never executes input content or silently replaces the input.

**Verification:** `node --test test/cli.test.js`

**Dependencies:** Tasks 2-4

**Files:** `bin/dinner-dag.js`, `src/cli.js`, `test/cli.test.js`

## Task 6: Release system

**Acceptance criteria:**

- [ ] `npm run verify` covers lint, tests, coverage, smoke, build, and pack dry run.
- [ ] Installed tarball completes a temporary-directory smoke test.
- [ ] README, repair playbook, CI, changelog, and release notes are complete.

**Verification:** `npm run verify`

**Dependencies:** Tasks 1-5

**Files:** `scripts/`, `.github/`, `README.md`, `docs/`, `CHANGELOG.md`

## Task 7: Public release and notification

**Acceptance criteria:**

- [ ] `main`, CI, `v0.1.0`, Release asset, contributors, and public URLs verify online.
- [ ] Gmail is sent to the authenticated account only after all preceding checks pass.

**Verification:** GitHub repository/Actions/Release reads and Gmail sent confirmation.

**Dependencies:** Task 6

**Files:** Git metadata and external GitHub/Gmail state
