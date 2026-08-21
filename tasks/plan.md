# Implementation Plan: Dinner DAG v0.1.0

## Overview

Build the risk-first core (contract and scheduler), then render it through four
formats, exercise the installed CLI, and finish with release automation and
public verification. Each phase leaves the repository runnable.

## Architecture Decisions

- One validated model enters pure graph/scheduling code.
- Renderers consume a schedule result and never re-run planning logic.
- The CLI owns filesystem I/O, exit codes, and boundary error mapping.
- Standard-library-only implementation keeps `npm ci --ignore-scripts`
  deterministic.

## Task List

### Phase 1: Foundation and contract

- [x] Task 1: Add package metadata, schema, examples, and validation tests.
- [x] Task 2: Implement boundary validation until focused tests pass.

### Checkpoint: Contract

- [x] Invalid IDs, references, cycles, limits, and demands fail predictably.
- [x] Example inputs validate without implementation-only defaults.

### Phase 2: Scheduling engine

- [ ] Task 3: Add failing dependency/resource scheduling tests.
- [ ] Task 4: Implement deterministic latest-fit scheduling and findings.

### Checkpoint: Engine

- [ ] Dependencies and capacities hold for every generated minute.
- [ ] Passive and hands-on work overlap in the example.
- [ ] Repeated runs are byte-for-byte deterministic.

### Phase 3: User-facing outputs

- [ ] Task 5: Test and implement text/JSON/SVG/HTML renderers.
- [ ] Task 6: Test and implement CLI commands and stable exit codes.

### Checkpoint: End to end

- [ ] A real command generates each format from both examples.
- [ ] Rendered user strings are escaped.
- [ ] Error paths preserve actionable messages.

### Phase 4: Release closure

- [ ] Task 7: Add recurring lint, smoke, build, packaging, and verify scripts.
- [ ] Task 8: Add README, failure playbook, contribution/security docs, CI,
  changelog, and release notes.
- [ ] Task 9: Review all code, run release gate, and repair findings.
- [ ] Task 10: Merge to main, create public repository, push, verify CI, tag and
  Release, then send Gmail notification.

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Greedy schedule mistaken for optimum | High | State the exact guarantee and test feasibility, not optimality |
| Visual output injection | High | Escape all external strings and test hostile fixtures |
| Windows/npm binary differences | Medium | Installed-tarball E2E plus OS CI matrix |
| GitHub CLI token is stale | High | Build locally first; use connected GitHub tooling or interactive re-auth only at publication |
| Scope drifts into recipe parsing | Medium | Keep adapters in explicit non-goals for v0.1.0 |

## Open Questions

None blocking implementation.
