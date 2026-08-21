# Failure and Repair Playbook

Start with the narrow command that failed. Do not skip a test, loosen validation,
or force an audit upgrade merely to make the gate green.

## Install fails

```powershell
node --version
npm --version
npm ci --ignore-scripts
```

Use Node 20 or newer. The project has no third-party dependencies, so a changed
lockfile or install-script prompt is unexpected: restore the committed
`package-lock.json` from Git and inspect the diff before continuing.

## A focused test fails

```powershell
node --test test/validate.test.js
node --test test/schedule.test.js
node --test test/render.test.js
node --test test/cli.test.js
```

Reproduce with the smallest matching file, fix the implementation or test data,
then run `npm test` once. Do not disable or rename the failing test.

## A plan exits 2

```powershell
node bin/dinner-dag.js check path/to/plan.json
```

Read the exact boundary error. Common causes are a non-`1.0` version, invalid
`HH:MM`, duplicate IDs, unknown dependencies/resources, a cycle, or an input
over 1 MiB. Compare against `schema/dinner-dag.schema.json`.

## A plan exits 3

The named task demands more units than the resource capacity. Split that task,
reduce its demand, or increase the real resource capacity in the plan. Dinner
DAG does not silently invent capacity.

## Lint or demo build fails

```powershell
npm run lint
npm run build
git diff -- docs/assets/sunday-roast.svg
```

Lint reports the exact file and line. A changed demo should follow a deliberate
engine/example change; otherwise fix the nondeterminism before committing it.

## Package smoke fails

```powershell
npm run package
npm pack --dry-run --json --ignore-scripts
```

Inspect the reported tarball contents. Runtime source, bin, schema, examples,
README, changelog, and license must be present. Tests, tasks, CI, `dist/`, and
local caches must not ship.

## Audit fails

```powershell
npm audit --audit-level=high
```

Do not run `npm audit fix --force`. Confirm the advisory and reachable path,
update one dependency at a time if a dependency is ever added, then rerun tests.

## CI fails after push

```powershell
gh run list --repo KanadeK/dinner-dag --limit 5
gh run view RUN_ID --repo KanadeK/dinner-dag --log-failed
```

Reproduce that job's Node/OS combination locally where possible, make a focused
fix, and push a new commit. Never move the release tag to hide a failed run.

## Release rollback

If `v0.1.0` is defective, leave the tag immutable, document the issue, fix on a
new branch, and publish `v0.1.1`. Consumers can keep using the previous tarball;
there is no database or remote state to migrate.
