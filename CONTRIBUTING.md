# Contributing

Thanks for helping Dinner DAG become a more useful and honest cooking planner.

1. Open an issue for public-contract changes before implementation.
2. Branch from `main` and keep one behavior per commit.
3. Write a failing behavior test first.
4. Run the focused test, then `npm test`, then `npm run verify` before review.
5. Keep the project zero-dependency unless a dependency is justified in an ADR.

Public schema and CLI changes must update `docs/spec.md`, examples, tests,
README, and changelog together. Do not add free-form recipe parsing, food-safety
claims, cloud features, or optimality claims under an unrelated fix.

Commit messages use `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, or `chore:`.
By participating, you agree to discuss code and trade-offs respectfully.
