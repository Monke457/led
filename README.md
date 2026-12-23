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

Breadlab coordinates the sibling Breadwall, Critter Chaos, Sloppy Jalopy and Dung Ho! applications.
All four share the existing Go module, web server package and assets.

All three games remain independent of the physical LED matrix.

On a trusted LAN, `go run ./cmd/breadlab -led-addr="" -share=https` starts
the games, Avahi name publishers and Caddy in one terminal. If you already
use the game address flags for direct IP access on Linux, the launcher
automatically advertises the corresponding `.local` names on the same ports.
See [phone and TV sharing](docs/home-network.md) for prerequisites and the
race-only TV option. Use `-share=off` to disable the helper.

Run this from the repository root:

```sh
go run ./cmd/breadlab
```

The default virtual display works on a laptop without LED hardware. One process
serves Breadwall at **http://localhost:8080**, Critter Chaos at
**http://localhost:8090**, [Sloppy Jalopy](docs/reelrally.md) at **http://localhost:8091**
and [Dung Ho!](docs/dungho.md) at **http://localhost:8092**.

Only Breadwall uses Basic Auth via `BREADWALL_USERNAME`, `BREADWALL_PASSWORD`
and `BREADWALL_PLAYER_PASSWORD`. All three games allow anonymous access.
Sloppy Jalopy shares controller input. Critter Chaos gives each browser
a separate save. Tap the buddy portrait beside the wallet for recovery keys.

**Upgrading an existing Critter save?** Back up the database with the server
stopped. Run `go run ./cmd/critter -legacy-key` once in the repository root
to obtain the original save's private key, then restart your usual launcher
and use **Restore save**. See [profiles and recovery](docs/critter-profiles.md)
for custom database paths and device linking.

**LAN change:** The combined launcher now binds all four HTTP ports to
127.0.0.1 by default. Use [local HTTPS and DNS](docs/home-network.md)
for access from other devices. Explicit address flags override this protection.
The standalone Pi launcher (`cmd/led`) still listens on all interfaces by default.
Restrict that listener separately and use HTTPS for credentials over the network.

Individual launchers use the **same** infrastructure, but start only their own application:

```sh
go run ./cmd/led                        # Breadwall only
go run ./cmd/critter  # Critter Chaos only
go run ./cmd/reelrally  # Sloppy Jalopy only
go run ./cmd/dungho     # Dung Ho! only
```

Do not run the same application twice against the same port/save. Breadlab
accepts `-led-addr`, `-critter-addr`, `-rally-addr`, `-dungho-addr`,
`-critter-db` and `-dungho-db`. Set any address to
an empty string to disable that application. The standalone commands accept
`-addr`. Critter Chaos and Dung Ho! also accept `-db`.

For the Pi deployment, `cmd/led` remains LED-only. Its existing `-tags rpi`
build uses the physical display; without the tag, Breadlab and Breadwall use
a virtual display. `cmd/critter`, `cmd/reelrally`, `cmd/dungho` and a Breadlab run with LED disabled never
open the display.

SQLite uses the existing Go version and the CGO sqlite3 driver; ensure a C
compiler is available. The Critter save defaults to `critter.db` in the repository
root, or to the old `critter-chaos/critter.db` if that file exists and the
new path does not. Profiles and sessions use the same database. Back up the
database with the server stopped.

### Layout

- `cmd/breadlab`: central four-application development launcher
- `cmd/led`: standalone Breadwall launcher (virtual/physical display)
- `cmd/critter`: standalone Critter Chaos launcher
- `cmd/reelrally`: standalone Sloppy Jalopy launcher
- `cmd/dungho`: standalone Dung Ho! launcher with a separate `dungho.db` save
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
terminal:

```sh
go run ./cmd/critter -addr 127.0.0.1:8091 -db /tmp/critter-smoke.db
```

In another terminal, with Python Playwright and Chromium installed:

```sh
CRITTER_URL=http://127.0.0.1:8091 python tests/critter_browser_smoke.py
CRITTER_URL=http://127.0.0.1:8091 python tests/critter_profiles.py
```

Use a fresh disposable database for each smoke run. The suite covers
five games, hatching, save reload and a mobile viewport. The actual Raspberry
Pi hardware is not required for these tests.
