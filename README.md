# LED Project

Programmable 32×32 WS2812B LED matrix powered by a Raspberry Pi 4.

## Goal

Build a programmable LED wall artwork, starting with Conway's Game of Life
and eventually experimenting with other generative effects and sensors.

## Hardware

- Raspberry Pi 4 Model B
- 1024 × WS2812B LEDs
- 32×32 matrix

## Critter Chaos (arcade + creature collection)

The game is independent of the physical LED matrix but is part of the same
Go module, server package, authentication and embedded web assets.

On the `critter-chaos` branch, run this from the repository root:

```sh
go run ./cmd/led
```

The default virtual display works on a laptop without LED hardware. One process
serves Breadwall at **http://localhost:8080** and Critter Chaos at
**http://localhost:8090**. Both listeners use the existing
`BREADWALL_USERNAME`, `BREADWALL_PASSWORD` and
`BREADWALL_PLAYER_PASSWORD` environment variables. The game allows both the
admin role and the `player` role, as with the existing games page; it has
one shared single-player save. Your browser may prompt for the same credentials
again on the different port. If your laptop shell does not already have the
Breadwall credentials set, set them in the shell before starting the program.
Keep the service on a trusted LAN; Basic Auth over plain HTTP is not encrypted.
Use the existing HTTPS setup if exposing either listener outside that network.

For game-only development, the optional launcher uses the **same** server package,
without starting the LED controller:

```sh
go run ./cmd/critter -addr 0.0.0.0:8090
```

Do not run that launcher and the combined process simultaneously against the
same port/save. You can disable Critter Chaos on the combined process with
`-critter-addr=""`, override addresses with `-addr` and `-critter-addr`, and
override the save with `-critter-db` (or `-db` for the game-only launcher).

SQLite uses the existing Go version and the CGO sqlite3 driver; ensure a C
compiler is available. The save defaults to `critter.db` in the repository
root, or to the old `critter-chaos/critter.db` if that file exists and the
new path does not. No save is moved or overwritten by this refactor. Back
up the database with the server stopped.

### Layout

- `cmd/led`: combined two-listener launcher, including virtual/physical display
- `cmd/critter`: optional game-only launcher
- `internal/server`: shared HTTP startup, authentication, routing and game handlers
- `internal/critter`: SQLite persistence and game progression
- `web/templates/critter*.html`: game templates
- `web/static/critter/`: original pixel-art game assets, CSS and JavaScript
- `web/static/htmx.min.js`: the same bundled HTMX used by Breadwall

### Gameplay and tests

Play Cloud Hopper, Snack Stack, Mochi Merge, Tangle Trouble and Bleep Bloops.
Earn Starbits, hatch eggs (80 Starbits; every tenth guarantees Rare or better),
upgrade buddies using Stardust, collect passive garden income, and clear
three-stage expeditions. 18 original creatures and six rarity tiers are available.
All currency is earned in-game. Browser scores are not anti-cheat hardened.

```sh
go test ./...
go vet ./...
```

Optional Chromium smoke tests use a disposable save on a separate port. In one
terminal, with temporary test credentials:

```sh
BREADWALL_PLAYER_PASSWORD=test-only go run ./cmd/critter -addr 127.0.0.1:8091 -db /tmp/critter-smoke.db
```

In another terminal, with Python Playwright and Chromium installed:

```sh
CRITTER_URL=http://127.0.0.1:8091 CRITTER_TEST_PASSWORD=test-only python tests/critter_browser_smoke.py
```

Use a fresh disposable database for each smoke run. The suite covers
five games, hatching, save reload and a mobile viewport. The actual Raspberry
Pi hardware is not required for these tests.
