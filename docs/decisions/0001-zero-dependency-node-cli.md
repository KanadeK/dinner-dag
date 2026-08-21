# ADR-001: Use a zero-dependency Node CLI and explicit JSON contract

## Status

Accepted

## Date

2026-08-21

## Context

The project needs a real scheduling engine, cross-platform installation, a
shareable visual artifact, and a small supply-chain surface. The first release
also needs deterministic examples and packaging that can be verified without a
browser or service.

## Decision

Use JavaScript ESM on Node 20+, the standard library, an explicit versioned JSON
format, and generated text/JSON/SVG/HTML. Keep the solver heuristic honest: a
deterministic latest-fit feasible schedule, not a global optimum claim.

## Alternatives Considered

### TypeScript plus third-party schema/CLI libraries

Better static types and ergonomics, but adds installation, compilation, audit,
and release complexity before the domain model is validated.

### Browser-first application

Good demos, but risks producing a polished shell before proving the scheduler.
The CLI can still generate browser-viewable artifacts from real output.

### Python plus an optimization solver

Could pursue mathematical optimality, but large native solver dependencies and
platform packaging conflict with the one-command, low-risk first release.

## Consequences

- Clone-and-run development has no third-party install scripts.
- Boundary validation is written explicitly and tested as a public contract.
- The input is more verbose than free-form recipes.
- Future optimal solvers or import adapters can consume the same validated model
  without changing the v1 contract.
