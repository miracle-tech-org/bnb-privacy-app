#!/usr/bin/env bash
# Entry point for GitHub Actions deploys. Installed once on the server as /usr/local/bin/payveil-deploy and
# bound to the CI SSH key in ~/.ssh/authorized_keys with command="/usr/local/bin/payveil-deploy",restrict
# so that key can do nothing else. The workflow passes the commit to deploy as the SSH command.
#
# Lives outside the repo on purpose: the checkout below rewrites the repo's files while this script runs.
set -euo pipefail

APP_DIR="${PAYVEIL_DIR:-/var/bnb-privacy-hackathon}"
BRANCH="${PAYVEIL_BRANCH:-master}"
sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"

if ! [[ "$sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "✖ expected a full commit SHA, got: '${sha}'" >&2
  exit 2
fi

# One deploy at a time
exec 9>/tmp/payveil-deploy.lock
flock 9

cd "$APP_DIR"
echo "▶ Fetch $BRANCH"
git fetch --quiet origin "$BRANCH"
# Only deploy commits that are on the deploy branch
if ! git merge-base --is-ancestor "$sha" "origin/$BRANCH"; then
  echo "✖ $sha is not on origin/$BRANCH" >&2
  exit 3
fi
git checkout --quiet --force "$BRANCH"
git reset --quiet --hard "$sha"
echo "▶ Checked out $(git log -1 --format='%h %s')"

exec bash scripts/deploy-vps.sh
