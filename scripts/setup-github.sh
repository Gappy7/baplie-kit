#!/usr/bin/env bash
# Configure the GitHub repository like a mature open-source project.
# Usage: ./scripts/setup-github.sh TON_PSEUDO/REPO
# Requires: gh CLI authenticated with admin rights on the repo.
set -euo pipefail

REPO="${1:?usage: $0 TON_PSEUDO/REPO}"

echo "→ Repository settings (squash-only, PR title as commit, auto-delete branches)"
gh api -X PATCH "repos/$REPO" \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -F allow_auto_merge=true \
  -F delete_branch_on_merge=true \
  -F allow_update_branch=true \
  -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=PR_BODY \
  -F has_discussions=true \
  -F has_wiki=false >/dev/null

echo "→ Security features"
gh api -X PUT "repos/$REPO/vulnerability-alerts" >/dev/null || true
gh api -X PUT "repos/$REPO/automated-security-fixes" >/dev/null || true
gh api -X PATCH "repos/$REPO" --input - >/dev/null <<'JSON' || true
{ "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" } } }
JSON

echo "→ Ruleset protecting main"
gh api -X POST "repos/$REPO/rulesets" --input - >/dev/null <<'JSON'
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [
    { "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request" }
  ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 1,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
      } },
    { "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          { "context": "CI OK" },
          { "context": "Conventional PR title" },
          { "context": "Analyze (javascript-typescript)" }
        ]
      } }
  ]
}
JSON

echo "→ Labels"
while IFS='|' read -r name color desc; do
  gh label create "$name" --repo "$REPO" --color "$color" --description "$desc" --force >/dev/null
done <<'LABELS'
bug|d73a4a|Something isn't working
enhancement|a2eeef|New feature or request
triage|ededed|Needs maintainer triage
parser|1d76db|edifact / core packages
validator|5319e7|Validation rules
viewer|0e8a16|3D/2D viewer
data|fbca04|Reference data & fixtures
good first issue|7057ff|Good for newcomers
help wanted|008672|Extra attention is needed
automated|cccccc|Opened by a bot
breaking|b60205|Breaking change
LABELS

echo "✓ Done. Remaining manual steps:"
echo "  - Settings → Pages → Source: GitHub Actions"
echo "  - Settings → Secrets → Actions → add NPM_TOKEN (granular, publish rights on @baplie-kit)"
echo "  - Replace TON_PSEUDO placeholders in .github/ and .changeset/"
