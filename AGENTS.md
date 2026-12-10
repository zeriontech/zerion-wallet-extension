## Agent skills

### Issue tracker

Issues live in Linear, team `WLT` (e.g. `WLT-1638`); publishing is deferred until an integration is configured. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default state-role labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`); creation is deferred with the Linear integration. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root, decisions in `docs/adr/`. See `docs/agents/domain.md`.

## E2E tests

One Playwright suite covers the extension UI and the dapp
(`e2e/dapp/*.spec.ts`). The dapp tests run against the hosted test dapp by
default; `DAPP_URL` overrides it for a local checkout. Local runs are headless:
no browser window, no focus stealing.

Prerequisite: `ZERION_API_DEVELOPMENT_KEY` in `.env`, so ZPI does not challenge
the suite. The `npm run test:e2e*` preflight copies `.env` from the main
checkout into the current worktree when the worktree has none, and reports only
whether the key is present. Never print `.env`. If the preflight cannot find
the token, stop and ask the user; only use `E2E_ALLOW_NO_TOKEN=1` if the user
accepts Cloudflare flakiness.

```shell
npm run test:e2e                                      # extension + dapp (hosted)
DAPP_URL=http://localhost:9011 npm run test:e2e       # local dapp instead
npm run test:e2e -- e2e/tests/login.spec.ts
npm run test:e2e -- e2e/dapp/signatures.spec.ts --grep "personal_sign"
npm run test:e2e -- --grep "Login"                    # group by title
```

- The preflight builds `dist-e2e` when it is missing or stale; set
  `E2E_SKIP_BUILD=1` to reuse the existing build.
- Background long runs with the agent's job/terminal runner.
- Headless is Chromium's new headless mode (`channel: 'chromium'` in
  `e2e/tests/test.ts`). Never switch the harness to branded Chrome
  (`channel: 'chrome'`): it cannot side-load the extension.
- Local runs stop at the first failure. `E2E_MAX_FAILURES=0 npm run test:e2e`
  runs the rest for flake triage; CI always runs every shard to completion.
- `E2E_HEADED=1 npm run test:e2e -- <args>` (or `npm run test:e2e:headed`)
  opens a real window. Use it only when a human asked to watch or you are
  debugging rendering; it takes over the screen.
- Details: `docs/e2e.md`.

## Commands

One package manager (npm, `package-lock.json` committed) and one toolchain (Vite+).
Run everything from the repo root; CI runs the same scripts.

| Task              | Command                                        |
| ----------------- | ---------------------------------------------- |
| Unit tests (full) | `npm run test:unit`                            |
| Lint              | `npm run lint:check`                           |
| Format check      | `npm run format:check`                         |
| Types             | `npm run typecheck`                            |
| Chrome build      | `npm run build:chrome`                         |
| E2E (hosted dapp) | `npm run test:e2e` (see the E2E section above) |

## Hooks (mandatory)

Husky runs both; they fail closed, so a missing tool exits non-zero instead of
skipping the check. Do not bypass with `--no-verify`.

- **pre-commit**: `lint-staged` — `vp lint --fix` and `vp fmt` on staged files
  only.
- **pre-push**: `lint:check`, `format:check`, `typecheck`, `test:unit` on the
  pushed tree (measured ~13s on an M-series Mac, full suite).

## CI budgets (enforced)

`scripts/ci-budget.mjs` prints measured vs budget for every step and fails the
step when it overruns. Measured on GitHub Actions before the change: CI run
96–128s, static job 22s, unit job 56s (npm ci 13s + tests 31s), e2e shards
82–99s.

| Step                  | Budget | Measured before |
| --------------------- | ------ | --------------- |
| `npm ci` (cache miss) | 20s    | 13s             |
| Lint                  | 6s     | 4s              |
| Format check          | 4s     | <1s             |
| Typecheck             | 6s     | 1s              |
| Unit tests, per shard | 30s    | 31s unsharded   |

Unit tests are split into 3 shards balanced by measured per-file duration
(`scripts/unit-shards.mjs`; weights come from a `vitest --reporter=json` run).
`--verify` fails the build if a test file is assigned to no shard or to two.
A new test file needs no edit: it gets the median weight and is still assigned.
Re-measure the table when a file's runtime changes materially.

## CI rules

- Every required job runs in parallel; no job waits on another.
- Never hide a failure: no retries, no wider timeouts, no skipped tests, no
  reduced required checks. A test that needs a retry has a bug.
- Full unit suite and all 5 e2e shards run on every PR. PR test selection is
  deliberately **not** enabled: this repo has no merge queue and `main` is only
  re-gated by the nightly `beta.yml`, so narrowing PRs would let a broken
  `main` sit until the next beta run. Do not add selection without adding a
  full-run gate on `main`.
- Force a full run (already the default) when a change touches:
  `package-lock.json`, `package.json`, `vite.config.ts`, `vitest.setup.ts`,
  `scripts/`, `.github/`, `tsconfig.json`, the Node version, or a cross-cutting
  `src/shared/` module.

## Test hygiene

- Isolate modules, reset state after every file, no order dependence.
- Banned in tests: `setTimeout`/sleeps as synchronization, shared global state,
  asserting on log strings, and tests that only restate an implementation.
- Fix the cause of a flake; do not retry it away. Never delete auth, privacy,
  migration, or concurrency tests to make a suite green.
