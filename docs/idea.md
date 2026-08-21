# Dinner DAG

## Problem Statement

How might we help a home cook turn several dishes into one realistic timeline,
so the food lands together without asking them to mentally juggle dependencies,
hands-on attention, burners, and oven capacity?

## Recommended Direction

Build a small, local CLI that compiles a versioned JSON dinner description into
a deterministic backward schedule. The useful unit is a step, not a recipe: a
passive roast can overlap knife work, while two hands-on steps cannot share one
`cook` resource. The output must explain when resource contention moved a step
earlier and flag food that waits longer than its declared tolerance.

The first release targets developers, recipe authors, and spreadsheet-minded
home cooks. Its distribution hook is a memorable visual demo: one command turns
a Thanksgiving-sized dependency graph into a terminal run sheet and a
self-contained SVG/HTML timeline.

## Key Assumptions to Validate

- [x] People describe multi-dish timing as a recurring problem and already make
  backward spreadsheets, lists, flow charts, or Gantt charts by hand.
- [x] GitHub search finds recipe managers, timers, and general DAG schedulers,
  but no direct match for a cooking-specific, resource-aware backward compiler.
- [ ] Users will accept a small explicit JSON format before recipe-import
  adapters exist; validate after release through issues and example forks.

## MVP Scope

- Versioned JSON input and JSON Schema.
- Boundary validation for resources, tasks, dependencies, cycles, and limits.
- Deterministic latest-fit scheduling with dependency and capacity constraints.
- Console, JSON, SVG, and self-contained HTML output.
- Conflict-shift explanations, wait-risk findings, and two realistic examples.
- Zero runtime dependencies, tests, CI, npm tarball, release notes, and a repair
  playbook.

## Not Doing (and Why)

- Free-form recipe or URL parsing — it adds unreliable extraction before the
  scheduling model has proved useful.
- Live timers, push notifications, accounts, or cloud sync — they turn a
  deterministic local compiler into a service.
- Oven-temperature compatibility or food-safety advice — those require domain
  policy and professional validation beyond this release.
- A global optimality claim — resource-constrained scheduling is combinatorial;
  v0.1.0 promises deterministic, feasible, late-start plans instead.

## Open Questions

- Whether Cooklang import should become the first adapter after real usage.
- Whether the wait-risk model needs separate "hold warm" and "rest" semantics.
