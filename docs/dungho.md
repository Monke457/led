# Dung Ho!

![Farm HQ before the first run](dungho.webp)

Run `go run ./cmd/dungho` or start all four apps with `go run ./cmd/breadlab`.
Open http://localhost:8092/ on the host. For a phone, use
[one-terminal sharing](home-network.md#one-terminal-for-mobile-play).
Direct IP mode advertises http://dungho.local:8092/ and `-share=https` gives
you https://dungho.local/. The race-only TV shortcut leaves this game private.

## Farm HQ

Choose **Start run** when you're ready. After a swarm or **Pause → End run**,
HQ shows your last result. The **Run log** keeps your ten most recent runs
and running totals for catches, Squidlies, banked coins and piles scooped.
The **Cow book** distinguishes breeds available in cattle draws from cows
you've raised. **Vacuums** and **Fly files** track tools bought and species caught.

Spend **Squidlies** in the **Workshop** between runs. A Housefly earns 1 Squidly,
a Bluebottle earns 2 Squidlies and the Gilded Flyking earns 12. Percentage
bonuses carry over until they add up to a whole Squidly. The first permanent
upgrade starts at 80 Squidlies. The Bug zapper costs 240 and drops stunned
flies on the rug. Vacuum them to collect their rewards. Skills, breed unlocks
and unspent Squidlies persist. Coins, the active herd and vacuum reset.

## A day on the farm

- On a phone, hold a thumb-width below a fly. Aim with the dot above the
  nozzle. Drag onto the swarm bar to reach the rug. With a mouse, aim directly.
  Glide slowly to avoid spooking flies. The centre pulls hardest.
- Leave the manure for more targets or tap a pile or **Scoop** to slow spawning.
  Up to 16 piles carry over between days. Watch the swarm bar. At capacity,
  get back below the limit before the countdown runs out.
- At sunset, finish the stragglers to bank the day's milk money. Income rises
  with each day and each cow. Invest in stronger suction or a cattle draw.
  Each draw offers three different breeds. Pick one or pass without a refund.
  At six cows, choose which cow to replace.
- Keep three rarities in your herd for a guaranteed Gilded Flyking at dawn.
  Reaching a breed's day permanently adds it to the pool, even on future runs.
- You can idle with the game visible. Hiding the tab pauses it. Audio starts
  on interaction.

## Saves

The Go listener stores snapshots in `dungho.db` using SQLite. Override it with
`-db` in the standalone launcher or `-dungho-db` in Breadlab. Stop the server
before copying the database. The browser simulates the game and saves every
four seconds during play and on transitions. A stale tab cannot overwrite a
newer snapshot. Play in one tab at a time.

Older saves convert the balance one for one and retain skills, discoveries,
run count and best day. Detailed history begins with HQ. An in-progress
run starts its log with the saved day's counters and is marked partial.
Vacuum history starts with the highest model in the saved run.

Each anonymous farm uses its own browser cookie, renewed for a year on load.
Use the same browser and hostname. Switching between localhost and the LAN
name, clearing cookies or leaving a private session can leave you on a new
farm. There is no recovery key or offline simulation. All currencies are
earned in-game. Progress is client reported and intended for casual LAN play.

## Checks

Run from the repository root with the Go toolchain, CGO, Node 22.12+ and Python 3.

```sh
go test ./...
go vet ./...
node --test tests/dungho_test.mjs
python3 -m unittest discover -s tests
```

For the optional touch and shop checks, start the game, then run
`python3 tests/dungho_browser_smoke.py` with Playwright and Chromium
installed. Set `CHROMIUM_BIN` or `DUNGHO_URL` to override the defaults.
The checks create disposable farm profiles.

The game loads its art, font and scripts locally. Music and effects use Web
Audio. The bundled Lilita One font is covered by the [SIL Open Font License](../web/static/dungho/OFL.txt).
