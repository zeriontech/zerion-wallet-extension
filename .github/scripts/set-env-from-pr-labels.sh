#!/usr/bin/env bash

set -e # Exit immediately if a command exits with a non-zero status.

PR_NUMBER="${1:-}"
if [ -z "$PR_NUMBER" ]; then
  echo "No PR number provided. Skipping reading ENV vars from PR labels."
  exit 0 # exit without failing
fi

LABELS=$(gh pr view $PR_NUMBER --json labels -q '.labels[].name')

while read -r line; do
  if [[ "$line" == ENV_* ]]; then
    ENV_ASSIGNMENT="${line#ENV_}" # removes ENV_ prefix
    ENV_NAME="${ENV_ASSIGNMENT%%=*}"
    if [[ "$ENV_ASSIGNMENT" == *=* ]]; then
      ENV_VALUE="${ENV_ASSIGNMENT#*=}"
    else
      ENV_VALUE=on # a bare ENV_* label keeps the boolean meaning
    fi
    echo "$ENV_NAME=$ENV_VALUE" >> "$GITHUB_ENV"
    echo "Set env var found in PR label: $ENV_NAME=$ENV_VALUE"
  fi
done <<< "$LABELS"
