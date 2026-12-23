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
upgrade starts at 280 Squidlies. The Bug zapper costs 1,200 and drops stunned
flies on the rug. Vacuum them to collect their rewards. Skills, breed unlocks
and unspent Squidlies persist. Coins, the active herd and vacuum reset.

## A day on the farm

- On a phone, hold a thumb-width below a fly. Aim with the dot above the
  nozzle. Drag just below the room to reach the rug. With a mouse, aim directly.
  Glide slowly to avoid spooking flies. The centre pulls hardest.
- Watch the window, sides and rug. Incoming flies leave streaks as they
  dart past your nozzle. Follow them and catch them as the streaks disappear.
- Each day brings more flies and stronger resistance to suction. From day 3,
  the **sunset rush** increases arrivals by 50% during the final eight seconds.
  The clock turns orange. Scooping before the rush buys you breathing room.
- Leave the manure for more targets or tap a pile or **Scoop** to slow spawning.
  Up to 16 piles carry over between days. Watch the bar above the room.
  The edges flash red when the bar reaches 80%. At capacity,
  get back below the limit before the countdown runs out.
- At sunset, finish the stragglers to bank the day's milk money. Income rises
  with each day and each cow. Invest in stronger suction or a cattle draw.
  Each draw offers three different breeds. Pick one or pass without a refund.
  At six cows, compare the incoming cow with your herd. Tap a herd member
  to replace it or choose **Back** to review the same draw again.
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

## Link a phone and laptop

1. On the device with your progress, open **Farm HQ → Profile → Create recovery key**.
   You can also open **Farm profile** while paused or **Profile** in the farm shop.
2. Save the key somewhere private. It appears once. Anyone with the key can
   use this farm. The farm number alone cannot restore it.
3. Open Dung Ho on the other device using the same Breadlab server. If you
   want to keep its current farm too, create and save a separate key for it first.
4. Open **Profile**, paste the first farm’s key and choose **Restore farm**.
   Check that both devices show the same farm number. Each browser now has
   its own session for the shared save.

Pause before switching devices and refresh the destination page if it was
already open. Play on one device at a time. If another device has saved
since you loaded the page, reload to pick up the latest checkpoint.

- **Replace recovery key** stops future restores with the old key. Devices
  already linked stay connected. You can replace a lost key on any linked device.
- **Start a new guest farm** switches this browser and its tabs to a fresh
  farm. Progress stays separate. Keep your key to return to the old farm.
- Browser sessions renew for one year each time you load the farm. You can
  restore after clearing cookies or changing between the IP and hostname.
  Without a key or a linked browser you can lose access.
- On first launch after this update, the server migrates existing farms and
  cookies automatically. Keep using the same database. Back it up with the
  server stopped before upgrading. A recovery key cannot replace a lost database.
- The database stores hashes of the session tokens and recovery keys.
  Dung Ho and Critter have separate profiles. Progress is client reported
  and intended for casual LAN play. There is no offline simulation.

## Checks

Run from the repository root with the Go toolchain, CGO, Node 22.12+ and Python 3.

```sh
go test ./...
go vet ./...
node --test tests/dungho_test.mjs
python3 -m unittest discover -s tests
```

For the optional touch, profile linking and shop checks, start the game, then run
`python3 tests/dungho_browser_smoke.py` with Playwright and Chromium
installed. Set `CHROMIUM_BIN` or `DUNGHO_URL` to override the defaults.
The checks create disposable farm profiles.

The game loads its art, font and scripts locally. Music and effects use Web
Audio. The bundled Lilita One font is covered by the [SIL Open Font License](../web/static/dungho/OFL.txt).
