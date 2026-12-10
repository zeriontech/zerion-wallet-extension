---
'zerion-wallet': patch
---

CI: enforce per-step budgets and shard unit tests three ways.

`scripts/ci-budget.mjs` fails a step that overruns its budget and prints the
measured time on every run; unit tests are balanced into three shards by
measured file duration (`scripts/unit-shards.mjs --verify` proves full
coverage). Adds a pre-push hook and documents the commands, budgets and
banned test patterns in `AGENTS.md`.
