# LED Project

Programmable 32×32 WS2812B LED matrix powered by a Raspberry Pi 4.

## Goal

Build a programmable LED wall artwork, starting with Conway's Game of Life
and eventually experimenting with other generative effects and sensors.

## Hardware

- Raspberry Pi 4 Model B
- 1024 × WS2812B LEDs
- 32×32 matrix

## Breadlab development entry point

Breadlab coordinates the sibling Breadwall, Critter Chaos and Sloppy Jalopy applications.
All three share the existing Go module, web server package, authentication and assets.

Critter Chaos and Sloppy Jalopy remain independent of the physical LED matrix.

Run this from the repository root:

```sh
go run ./cmd/breadlab
```

The default virtual display works on a laptop without LED hardware. One process
serves Breadwall at **http://localhost:8080**, Critter Chaos at
**http://localhost:8090** and [Sloppy Jalopy](docs/reelrally.md) at **http://localhost:8091**. All listeners use the existing
`BREADWALL_USERNAME`, `BREADWALL_PASSWORD` and
`BREADWALL_PLAYER_PASSWORD` environment variables. Critter Chaos allows both the
admin role and the `player` role, as with the existing games page; it has
one shared single-player save. Your browser may prompt for the same credentials
again on the different port. If your laptop shell does not already have the
Breadwall credentials set, set them in the shell before starting the program.
Keep the service on a trusted LAN; Basic Auth over plain HTTP is not encrypted.
Use the existing HTTPS setup if exposing any listener outside that network.

Individual launchers use the **same** infrastructure, but start only their own application:

```sh
go run ./cmd/led                        # Breadwall only
go run ./cmd/critter -addr 0.0.0.0:8090  # Critter Chaos only
go run ./cmd/reelrally -addr 0.0.0.0:8091  # Sloppy Jalopy only, available to the TV
```

Do not run the same application twice against the same port/save. Breadlab
accepts `-led-addr`, `-critter-addr`, `-rally-addr` and `-critter-db`. Set any address to
an empty string to disable that application. The standalone commands accept
`-addr` and Critter Chaos also accepts `-db`.

For the Pi deployment, `cmd/led` remains LED-only. Its existing `-tags rpi`
build uses the physical display; without the tag, Breadlab and Breadwall use
a virtual display. `cmd/critter`, `cmd/reelrally` and a Breadlab run with LED disabled never
open the display.

SQLite uses the existing Go version and the CGO sqlite3 driver; ensure a C
compiler is available. The save defaults to `critter.db` in the repository
root, or to the old `critter-chaos/critter.db` if that file exists and the
new path does not. No save is moved or overwritten by this refactor. Back
up the database with the server stopped.

### Layout

- `cmd/breadlab`: central two-application development launcher
- `cmd/led`: standalone Breadwall launcher (virtual/physical display)
- `cmd/critter`: standalone Critter Chaos launcher
- `internal/breadlab`: shared application lifecycle coordinator
- `internal/breadwall`: display and LED controller lifecycle
- `internal/server`: shared HTTP startup, authentication, routing and game handlers
- `internal/critter`: SQLite persistence and game progression
- `web/templates/critter*.html`: game templates
- `web/static/critter/`: original pixel-art game assets, CSS and JavaScript
- `web/static/htmx.min.js`: the same bundled HTMX used by Breadwall

## Critter Chaos gameplay and tests

Play Cloud Hopper, Snack Stack, Mochi Merge, Tangle Trouble and Bleep Bloops.
Earn Starbits, hatch eggs (80 Starbits; every tenth guarantees Rare or better),
upgrade buddies using Stardust, collect passive garden income, and clear
60 arcade levels (12 per game), with matching buddy gameplay assists. Send up to
three critters on nine timed expeditions (30 seconds to eight hours), with success
odds based on team power. Failed teams rest before another expedition, but
can still play arcade games. The 100-stage Arcade Trail grants stage loot,
stackable temporary relics every five stages, permanent first-milestone rewards,
and a retry assist based on the best stage. Losing or forfeiting ends the trail.
18 original creatures and six rarity tiers are available.
Existing SQLite saves retain currency, critters, unlocked arcade levels and mission
clears. In-flight legacy expeditions retain guaranteed loot. The highest unlocked
arcade level is selected by default. Direct paths: /arcade, /hatchery, /critterdex,
/expeditions.
All currency is earned in-game. Browser scores are not anti-cheat hardened.

```sh
go test ./...
go vet ./...
node tests/critter_physics_test.js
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
