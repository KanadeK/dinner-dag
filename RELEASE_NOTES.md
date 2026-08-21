# Dinner DAG v0.1.0

Dinner DAG turns multi-dish cooking steps into one feasible run sheet. Point it
at the Sunday roast example and it schedules eleven dependent steps around one
cook, one oven shelf, and two burners, while showing real passive overlap.

Highlights:

- deterministic backward scheduling from a target serve time;
- explicit dependency and resource-capacity guarantees;
- text, JSON, SVG, and HTML from one schedule result;
- actionable errors and wait-risk findings;
- zero runtime dependencies and a verified npm tarball.

Quick acceptance:

```powershell
npm ci --ignore-scripts
npm run verify
node bin/dinner-dag.js plan examples/sunday-roast.json
```

This release does not parse recipe webpages, run live timers, make food-safety
decisions, or claim global optimality.
