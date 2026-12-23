# Dung Ho!

![The living room and pasture on day one](dungho.webp)

Run `go run ./cmd/dungho` or start all four apps with `go run ./cmd/breadlab`.
Open http://localhost:8092/ on the host. For a phone, use
[one-terminal sharing](home-network.md#one-terminal-for-mobile-play).
Direct IP mode advertises http://dungho.local:8092/ and `-share=https` gives
you https://dungho.local/. The race-only TV shortcut leaves this game private.

## A day on the farm

- Hold near a fly and glide the nozzle into range. Fast sweeps spook flies.
  The centre pulls hardest. The book shows the species, payouts and breeds.
- Leave the manure for more targets or tap a pile or **Scoop** to slow spawning.
  Up to 16 piles carry over between days. Watch the swarm bar. At capacity,
  get back below the limit before the countdown runs out.
- At sunset, finish the stragglers to bank the day's milk money. Income rises
  with each day and each cow. Invest in stronger suction or a cattle draw.
  Each draw offers three different breeds. Pick one or pass without a refund.
  At six cows, choose which cow to replace.
- Keep three rarities in your herd for a guaranteed Gilded Flyking at dawn.
  Reaching a breed's day permanently adds it to the pool, even on future runs.
- After a wipeout or **Pause → End run**, spend Buzzbucks on permanent skills.
  Coins, cows and vacuums reset. The zapper drops flies on the rug. Vacuum
  the bodies to collect the rewards. You can idle with the game visible.
  Hiding the tab pauses it. Audio starts on interaction.

## Saves

The Go listener stores snapshots in `dungho.db` using SQLite. Override it with
`-db` in the standalone launcher or `-dungho-db` in Breadlab. Stop the server
before copying the database. The browser simulates the game and saves every
four seconds during play and on transitions. A stale tab cannot overwrite a
newer snapshot. Play in one tab at a time.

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

The game loads its art, font and scripts locally. Music and effects use Web
Audio. The bundled Lilita One font is covered by the [SIL Open Font License](../web/static/dungho/OFL.txt).
