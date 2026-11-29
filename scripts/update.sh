#!/usr/bin/env bash

set -euo pipefail

BIN_DIR="bin"
EXECUTABLE="${BIN_DIR}/breadwall"
VERSION_FILE="${BIN_DIR}/deployed-version"

NEW_EXECUTABLE="${EXECUTABLE}.new"
BACKUP_EXECUTABLE="${EXECUTABLE}.bak"
BACKUP_VERSION_FILE="${VERSION_FILE}.bak"

SERVICE_NAME="breadwall.service"
HEALTH_URL="http://localhost:8080/health"

DEPLOYMENT_MARKER="/etc/breadwall/deployment"
REPO_PATH="/home/binbag/led"
LOCK_FILE="${BIN_DIR}/update.lock"
STATUS_FILE="${BIN_DIR}/update-status"
STATUS_FILE_TMP="${BIN_DIR}/update-status-tmp"

FAILURE_STATUS="Update failed."

check_health() {
	for i in {1..10}
	do
		if curl --max-time 2 -fs "$HEALTH_URL" > /dev/null; then
			return 0
		fi
		sleep 1
	done
	return 1
}

rollback() {
	mv "$BACKUP_EXECUTABLE" "$EXECUTABLE"

	if [ -f "$BACKUP_VERSION_FILE" ]; then
		cp "$BACKUP_VERSION_FILE" "$VERSION_FILE" 
	fi
}

set_status() {
    echo "$1" > "$STATUS_FILE_TMP" && mv "$STATUS_FILE_TMP" "$STATUS_FILE"
}

on_exit() {
    local exit_code=$?

    if [[ "$exit_code" != 0 ]]; then
        set_status "$FAILURE_STATUS" || echo "Failed to write update status." >&2
    fi

    exit "$exit_code"
}

# Anti-monkey-business check: only allow destructive updates on explicitly configured deployment machines.
if [[ ! -f "$DEPLOYMENT_MARKER" ]]; then
    echo "Not a Breadwall deployment environment. Aborting."
    exit 1
fi
 
# Navigate to the repository root, regardless of where the script was invoked from.
cd "$(dirname "$0")/.."

# Verify the intended deployment checkout.
if [[ "$(pwd -P)" != "$REPO_PATH" ]]; then
    echo "Unexpected repository path. Aborting."
    exit 1
fi

# Verify the deployment branch.
if [[ "$(git branch --show-current)" != "master" ]]; then
    echo "Not on deployment branch. Aborting."
    exit 1
fi

mkdir -p "$BIN_DIR"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
	echo "Failed to acquire lock. Aborting."
	exit 1
fi
echo "Lock acquired..."

trap on_exit EXIT
set_status "Checking for updates..."

echo "Fetching latest changes..."
git fetch origin

echo "Comparing versions..."
REMOTE=$(git rev-parse origin/master)
DEPLOYED=""

if [[ -f "$VERSION_FILE" ]]; then
    DEPLOYED=$(cat "$VERSION_FILE")
fi

if [[ "$DEPLOYED" == "$REMOTE" ]] && [[ -x "$EXECUTABLE" ]] && systemctl is-active --quiet "$SERVICE_NAME" && check_health; then
    echo "Already up to date."
	set_status "Already up to date."
    exit 0
fi

set_status "Cleaning deployment environment..."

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
set_status "Running tests..."
go test -tags rpi ./internal/... ./web ./cmd/led

echo "Building Breadwall..."
set_status "Building Breadwall..."
go build -tags rpi -o "$NEW_EXECUTABLE" ./cmd/led

if [ -f "$BACKUP_EXECUTABLE" ] || [ -f "$BACKUP_VERSION_FILE" ]; then
	echo "Backup file(s) already exist. Unresolved update requires investigation. Aborting."
	exit 1
fi

if [ -f "$EXECUTABLE" ]; then
	set_status "Creating backups..."
	echo "Backing up current deployment..."
	cp "$EXECUTABLE" "$BACKUP_EXECUTABLE"

	if [[ -f "$VERSION_FILE" ]]; then
		cp "$VERSION_FILE" "$BACKUP_VERSION_FILE"
	fi
fi

echo "Installing new build..."
set_status "Installing new build..."
rm -f "$VERSION_FILE"
mv "$NEW_EXECUTABLE" "$EXECUTABLE"

echo "Restarting Breadwall..."
set_status "Restarting Breadwall..."
RESTART_FAILED=false
if ! sudo -n systemctl restart "$SERVICE_NAME"; then
    echo "Restart failed"
	RESTART_FAILED=true
fi

echo "Verifying deployment..."
if [[ "$RESTART_FAILED" == true ]] || ! systemctl is-active --quiet "$SERVICE_NAME" || ! check_health; then
	if [ -f "$BACKUP_EXECUTABLE" ]; then
		echo "Health check failed, rolling back..."
		set_status "Rolling back..."
		rollback

		echo "Restarting Breadwall..."
		if sudo -n systemctl restart "$SERVICE_NAME" && systemctl is-active --quiet "$SERVICE_NAME" && check_health; then
			echo "Removing backup files..."
			rm -f "$BACKUP_EXECUTABLE"
			rm -f "$BACKUP_VERSION_FILE"

			echo "Rollback successful." 
			FAILURE_STATUS="Update failed, previous version restored."
		else
			echo "Rollback failed." 
			FAILURE_STATUS="Update failed, rollback failed."
		fi
	else
		echo "Health check failed, rollback not possible. Aborting."
		FAILURE_STATUS="Update failed, rollback not possible."
	fi
	exit 1
fi

echo "$REMOTE" > "$VERSION_FILE"

echo "Removing backup files..."
rm -f "$BACKUP_EXECUTABLE"
rm -f "$BACKUP_VERSION_FILE"

echo "Deployment complete!"
set_status "Deployment complete."
