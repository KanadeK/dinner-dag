# Architecture

```text
JSON file
  -> size and JSON boundary
  -> validatePlan (version, shape, references, DAG)
  -> schedulePlan (reverse-topological latest-fit scheduling)
  -> one immutable schedule result
  -> text | JSON | SVG | HTML renderer
```

The CLI owns filesystem I/O and exit-code mapping. Validation returns a fresh
normalized model; graph and renderer functions trust that internal contract.
No plan string reaches a shell, network, `eval`, or unescaped markup.

## Scheduling

The scheduler starts with terminal tasks and walks the dependency graph in
reverse. A ready task's deadline is the earliest already-scheduled successor,
or serving time when it has no successor. It searches backward minute by minute
for the latest interval whose resource demand fits capacity.

Ready tasks are ordered by:

1. smallest declared `maxWaitMinutes`;
2. longest duration;
3. lexical task ID.

This makes the output reproducible and favors fragile finishing steps. The
planning horizon is the sum of all durations, so serial execution remains a
feasible fallback for any acyclic model whose individual demands fit capacity.
The heuristic may not minimize every wait; the output therefore reports facts
and never labels itself globally optimal.

## Public stability

The input schema, JSON output `schemaVersion`, field names, ordering rules, CLI
flags, and exit codes are public behavior. Additive fields are preferred. A
breaking change requires a new schema version and major package version.
