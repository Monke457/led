#!/usr/bin/env bash

set -euo pipefail

# Anti-monkey-business check: only allow destructive updates on explicitly configured deployment machines.
if [[ ! -f /etc/breadwall/deployment ]]; then
    echo "Not a Breadwall deployment environment. Aborting."
    exit 1
fi
 
# Navigate to the repository root, regardless of where the script was invoked from.
cd "$(dirname "$0")/.."

# Verify the intended deployment checkout.
if [[ "$(pwd -P)" != "/home/binbag/led" ]]; then
    echo "Unexpected repository path. Aborting."
    exit 1
fi

# Verify the deployment branch.
if [[ "$(git branch --show-current)" != "master" ]]; then
    echo "Not on deployment branch. Aborting."
    exit 1
fi

echo "Fetching latest changes..."
git fetch origin

echo "Comparing versions..."
VERSION_FILE="bin/deployed-version"
REMOTE=$(git rev-parse origin/master)
DEPLOYED=""

if [[ -f "$VERSION_FILE" ]]; then
    DEPLOYED=$(cat "$VERSION_FILE")
fi

if [[ "$DEPLOYED" == "$REMOTE" ]] && [[ -x bin/breadwall ]] && systemctl is-active --quiet breadwall.service; then
    echo "Already up to date."
    exit 0
fi

echo "Reseting local changes..."
git reset --hard "$REMOTE"

echo "Removing local untracked changes..."
git clean -fd

# Still unclean sadge. Refuse to deploy with uncommitted changes.
if [[ -n "$(git status --porcelain)" ]]; then
    echo "Working tree is not clean. Aborting update."
    exit 1
fi

echo "Running tests..."
go test ./internal/... ./web ./cmd/led

echo "Building Breadwall..."
mkdir -p bin
go build -o bin/breadwall.new ./cmd/led

echo "Installing new build..."
rm -f "$VERSION_FILE"
mv bin/breadwall.new bin/breadwall

echo "Restarting Breadwall..."
sudo systemctl restart breadwall.service

echo "Verifying deployment..."
systemctl is-active --quiet breadwall.service

echo "$REMOTE" > "$VERSION_FILE"

echo "Deployment complete!"
