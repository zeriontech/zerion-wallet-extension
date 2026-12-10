#!/usr/bin/env node

/**
 * Fail a CI step when it runs over its budget.
 *
 * Budgets are the contract that keeps feedback under a minute; a step that
 * silently grows is the bug this makes visible. The measured time is printed
 * either way so a green run still tells you how much headroom is left.
 *
 * Usage:
 *   node scripts/ci-budget.mjs --budget 6 --label "lint" -- npm run lint:check
 *   node scripts/ci-budget.mjs --budget 30 --label "unit tests" -- sh -c '...'
 *
 * The command runs with stdout/stderr inherited and its own exit code wins;
 * only a command that succeeded and overran the budget fails for the budget.
 */

import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
let budget;
let label = 'step';
const command = [];
for (let index = 0; index < argv.length; index += 1) {
  const arg = argv[index];
  if (arg === '--budget') budget = Number(argv[(index += 1)]);
  else if (arg === '--label') label = argv[(index += 1)];
  else if (arg === '--') {
    command.push(...argv.slice(index + 1));
    break;
  } else {
    console.error(`ci-budget: unexpected argument ${arg}`);
    process.exit(2);
  }
}

if (!Number.isFinite(budget) || budget <= 0 || command.length === 0) {
  console.error(
    'ci-budget: usage: ci-budget.mjs --budget <seconds> [--label <name>] -- <command> [args...]',
  );
  process.exit(2);
}

const started = performance.now();
const result = spawnSync(command[0], command.slice(1), {
  stdio: 'inherit',
  shell: false,
  env: process.env,
});
const seconds = (performance.now() - started) / 1000;
const status = result.status ?? (result.signal ? 1 : 1);
const verdict = seconds > budget ? 'OVER' : 'ok';

console.log(`ci-budget: ${label} ${seconds.toFixed(1)}s / ${budget}s budget (${verdict})`);

if (status !== 0) process.exit(status);
if (seconds > budget) {
  console.error(`ci-budget: ${label} exceeded its budget by ${(seconds - budget).toFixed(1)}s`);
  process.exit(1);
}
