#!/usr/bin/env bash

set -euo pipefail

# Navigate to the repository root, regardless of
# where the script was invoked from.
cd "$(dirname "$0")/.."

# Refuse to deploy with uncommitted changes.
if [[ -n "$(git status --porcelain)" ]]; then
    echo "Working tree is not clean. Aborting update."
    exit 1
fi

echo "Fetching latest changes..."
git pull --ff-only origin master

echo "Running tests..."
go test ./internal/... ./web ./cmd/led

echo "Building Breadwall..."
mkdir -p bin

go build -o bin/breadwall.new ./cmd/led

echo "Installing new build..."
mv bin/breadwall.new bin/breadwall

echo "Restarting Breadwall..."
sudo systemctl restart breadwall.service

echo "Deployment complete!"
