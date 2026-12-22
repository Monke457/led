# Critter Chaos

An original, local-first single-player pixel-art arcade/creature collection game. Separate from Breadwall; no LED hardware or services needed.

## Run on your laptop

Requires Go 1.24.6 or newer and a C compiler (CGO is used by the bundled SQLite driver). On Debian/Ubuntu, install build-essential if gcc is missing; on Arch, install base-devel. Go downloads the SQLite driver on the first build. No Node/npm, CDN, or runtime internet connection is required.

```sh
go mod download
go run ./cmd/critter
```

Visit http://localhost:8090. The default address is loopback only. Port 8090 avoids Breadwall's 8080.

To build a standalone executable:

```sh
go build -o critter ./cmd/critter
./critter
```

## Play from your phone

Run on your trusted home network:

```sh
./critter -addr 0.0.0.0:8090
# or: go run ./cmd/critter -addr 0.0.0.0:8090
hostname -I
```

On a phone on the same Wi-Fi, open http://LAPTOP_IP:8090 (replace LAPTOP_IP with your laptop's LAN address). If blocked, check your firewall and Wi-Fi client isolation. Do not expose the port to the internet or use public Wi-Fi: this is an intentionally single-player, unauthenticated local service. Your laptop must be running the server. Both devices see the same save; refresh or refocus the page if another device played.

## Gameplay

- Cloud Hopper: tap/Space to fly between gates.
- Snack Stack: tap/Space to align and stack blocks.
- Mochi Merge: drop matching fruit to merge them; tap or use arrow keys and Space.
- Tangle Trouble: drag nodes to uncross wires.
- Bleep Bloops: repeat the light pattern using pads or keys 1–4.
- Hatchery: spend 80 Starbits on an egg; every tenth egg guarantees Rare or higher. All currency is earned in-game. Duplicates grant Stardust.
- Critterdex: discover 18 original critters, upgrade them and equip one for bonus rewards in their favorite game.
- Critter Garden: your collection produces Starbits even while the app is closed. Harvest the accrued currency on return (12 hours of capacity).
- Expeditions: clear three challenges, pick relics between stages, earn a permanent reward multiplier. Failures end the run but keep previous rewards.

You start with Miso and 160 Starbits. Progress is written automatically to `critter.db` (SQLite), including currency, collection, upgrades, high scores and expedition progress. Back up the database with the server stopped. Use `-db /path/to/save.db` for a different save. In-progress minigames are not saved; finish a run to bank its score. There are no accounts, purchases or external services.

## Architecture

Same approach as Breadwall: Go `net/http`, embedded Go HTML templates and static assets, locally bundled HTMX 2.0.11 for wallet refreshes, vanilla JavaScript Canvas games, and CSS. SQLite stores the single-player state as an atomic JSON document. The server controls the economy, hatch probabilities and one-time run rewards; gameplay scoring is browser-side, deliberately not multiplayer/anti-cheat hardened.

- `cmd/critter`: entry point and launch flags
- `internal/game`: critter catalog, persistence, rewards, progression
- `internal/server`: HTTP routes and action API
- `web/templates`: page and wallet fragment
- `web/static`: styling, original pixel art, game engines and UI

## Testing

```sh
go test ./...
go vet ./...
```

Optional real-browser smoke suite: install Python Playwright and its Chromium browser; start the game against a **fresh disposable database** and then run:

```sh
go run ./cmd/critter -db /tmp/critter-testing.db
# from another terminal:
python tests/browser_smoke.py
```

Set `CRITTER_URL` or `CHROMIUM_BIN` if using another URL or Chromium executable. The smoke script exercises all five games, hatching, save reload and the mobile layout. Tested on Chromium desktop and an emulated 390px phone viewport; actual phone hardware was not available. Economy balancing and long-term gameplay will benefit from playtesting.

## GitHub branch

Critter Chaos lives in its own Go module in the `critter-chaos/` directory of the `critter-chaos` branch of `Monke457/led`. The original Breadwall files and master branch remain untouched.

To check out separately without switching your existing Breadwall working directory:

```sh
git clone --branch critter-chaos --single-branch https://github.com/Monke457/led.git critter-chaos-workspace
cd critter-chaos-workspace/critter-chaos
go run ./cmd/critter
```
