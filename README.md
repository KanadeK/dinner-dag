# Dinner DAG

**Compile several dishes into one conflict-aware cooking timeline.**

[![CI](https://github.com/KanadeK/dinner-dag/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/dinner-dag/actions/workflows/ci.yml)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
[![Zero dependencies](https://img.shields.io/badge/runtime_dependencies-0-0f766e.svg)](package.json)

Dinner DAG works backward from serving time. It understands step dependencies
and shared capacity such as one cook, two burners, or one oven shelf, so passive
work can overlap while hands-on conflicts stay visible. It is a local CLI with
no accounts, network calls, AI, or runtime packages.

![A real Dinner DAG timeline generated from the Sunday roast example](docs/assets/sunday-roast.svg)

## Why it exists

Recipe apps organize dishes. Multi-timers count down. Neither answers the hard
question: **what should I start now so everything reaches the table together?**
Dinner DAG compiles step-level facts into a reproducible run sheet and explains
when a resource conflict moved work earlier.

## Quick start

Requires Node.js 20 or newer.

```powershell
git clone https://github.com/KanadeK/dinner-dag.git
cd dinner-dag
npm ci --ignore-scripts
node bin/dinner-dag.js plan examples/sunday-roast.json
```

Generate a shareable page:

```powershell
node bin/dinner-dag.js plan examples/sunday-roast.json --format html --output dinner.html
```

Or inspect the released CLI directly from GitHub:

```powershell
npx --yes github:KanadeK/dinner-dag --help
```

## Commands

| Command | Result |
| --- | --- |
| `dinner-dag check PLAN` | Validate and prove the plan is schedulable |
| `dinner-dag plan PLAN` | Print a chronological text run sheet |
| `--serve-at HH:MM` | Override the plan's local serving time |
| `--format text\|json\|svg\|html` | Select one of four deterministic outputs |
| `--output PATH` | Write to an explicit path instead of stdout |
| `--help` / `--version` | Show the public CLI contract |

Exit `2` means usage/input validation failed. Exit `3` means an individual task
asks for more of a resource than exists. Other filesystem/runtime failures exit
`1` with their original message.

## Input in one minute

```json
{
  "schemaVersion": "1.0",
  "name": "Pasta night",
  "serveAt": "19:00",
  "resources": [
    { "id": "cook", "label": "Hands-on cook", "capacity": 1 },
    { "id": "burner", "label": "Stove burner", "capacity": 2 }
  ],
  "tasks": [
    {
      "id": "boil-water",
      "dish": "Pasta",
      "label": "Bring water to a boil",
      "durationMinutes": 12,
      "resources": { "burner": 1 }
    },
    {
      "id": "cook-pasta",
      "dish": "Pasta",
      "label": "Cook pasta",
      "durationMinutes": 10,
      "dependsOn": ["boil-water"],
      "resources": { "cook": 1, "burner": 1 },
      "maxWaitMinutes": 0
    }
  ]
}
```

Use the full [JSON Schema](schema/dinner-dag.schema.json) and the two committed
[examples](examples/). Model passive phases as separate tasks without the
`cook` resource; that is what allows realistic overlap.

## What the scheduler guarantees

- Every dependency finishes before its successor starts.
- Resource usage never exceeds declared capacity.
- The result is deterministic for the same input and serve time.
- Work is placed as late as the selected priority permits.
- Resource shifts and waits above `maxWaitMinutes` are reported.

Dinner DAG does **not** claim global mathematical optimality, interpret food
safety, or reconcile oven temperatures. Those boundaries are deliberate; see
[the architecture](docs/architecture.md) and [ADR-001](docs/decisions/0001-zero-dependency-node-cli.md).

## Verify from source

```powershell
npm run verify
```

That single gate runs syntax/data linting, coverage, real CLI smoke tests for
both examples and all output formats, demo generation, tarball installation
smoke, dependency audit, and `npm pack --dry-run`.

If a command fails, use the [failure and repair playbook](docs/failure-playbook.md).
Research and differentiation evidence lives in [docs/research.md](docs/research.md).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for the test-first workflow. Report
security issues through [GitHub's private advisory form](https://github.com/KanadeK/dinner-dag/security/advisories/new),
not a public issue.

MIT licensed. Dinner DAG is planning software, not food-safety advice.
