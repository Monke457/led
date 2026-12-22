# Reel Rally! • Breadlab

A one-screen, three-player LAN racer. One person can practise by leaving the other two parked. There are no bots. The three horizontal cameras follow the same race.

## Host on Linux

Run from the Breadlab repository root with your existing Breadwall login environment.
The player account uses BREADWALL_PLAYER_PASSWORD. Sign in separately on the laptop and TV.
Use a trusted home network because Basic Auth over HTTP is unencrypted.

    go run ./cmd/reelrally -addr 0.0.0.0:8091

This invokes Breadlab with only the racer enabled. Omit -addr for laptop-only loopback.
The combined launcher also includes Reel Rally on 8091 by default. To disable it use
`go run ./cmd/breadlab -rally-addr=""`. Use only one launcher at a time.

1. Try http://localhost:8091/ on your laptop. Press Enter, hold W and use Q to jump. F11 goes fullscreen on desktop.
2. Open http://LAPTOP-IP:8091/ on the TV on the same home Wi-Fi. Substitute the laptop's Wi-Fi IPv4 address from `hostname -I`. Avoid guest Wi-Fi with client isolation.
3. For direct play, pair all pads to the display device. Open Pads, press a button on each and check that three separate rows respond. Players follow browser gamepad index order. Recheck after reconnecting. Use Remap to bind eight inputs for each player. Release all buttons and centre the stick between prompts. Sideways Joy-Cons may need SL and SR, and two stick directions for tilt. Use distinct buttons. The browser must report three separate devices. Some systems merge Joy-Cons. Motion controls are not required.
4. If the TV browser lacks gamepad support or blocks it on HTTP, pair to the laptop instead. Open http://localhost:8091/?relay on the laptop, leave it foreground and keep the normal race page on the TV. Use one relay tab only. Laptop keyboard and pads now drive the TV. In the relay, Enter starts and Esc pauses or backs out on the TV. Remap locally on the relay if needed. Very short taps may be missed on slow networks.
5. If the TV cannot render smoothly or support EventSource, use the laptop browser over HDMI with Bluetooth pads paired to the laptop. Close the relay when playing directly.

## Controls

| Action | Pad default | P1 | P2 | P3 |
|---|---|---|---|---|
| Accelerate | ZR | W | Up | I |
| Brake | ZL | S | Down | K |
| Nose up / down | Stick left / right | A / D | Left / Right | J / L |
| Jump | Bottom face | Q | Slash | U |
| Use pickup | Right face or left face | E | Period | O |

On a Swiss keyboard P2 uses the physical US slash position beside right Shift. Keyboard rollover may limit simultaneous presses. Pad labels assume standard browser mapping. Triggers behave digitally.

Tilt picks a vehicle, jump and item cycle courses. Start (+ or Enter) races, pauses, resumes or advances to the next course. Back (− or Esc) pauses and returns to the garage on a second press. R restarts from pause or results. T opens diagnostics in the garage. M toggles all sound. Use Enable sound on the display device if the browser blocks audio from gamepad input. Each course has an original Web Audio score. The relay stays silent. Starting positions rotate after a race. Finish within 25 seconds of the winner and within 150 seconds overall.

## Tricks

Jump near the lip of a ramp to reach a gold express route. Watch for long gaps with JUMP signs. Hold tilt for a full rotation and release near upright to get a landing boost. A bad landing costs speed. Drop onto a rival to bounce off and stun them. Each driver can collect the same box once. Fire before the next box.

Blue platforms are stepping stones, red platforms move vertically and gold platforms boost you along the upper route. Stay grounded at the entrance to take a carnival loop. Once on the rail, control speed with the throttle and brake. Jump and item use resume on exit.

The badge trailing your kart shows the held item. The HUD lists its action.

* **Boost** gives a short sprint. Keep accelerating to ease back to cruising speed.
* **Fire pie** shoots down the track.
* **Shield + boost** grants speed and invulnerability.
* **Drop TNT** leaves a trap behind you.
* **High jump** gives six seconds of higher jumps.
* **Launch rivals** throws nearby opponents into the air.
* **Pull ahead** pulls you towards the next rival or gives a short boost in first place.

## Smoke test

With the server running and BREADWALL_PLAYER_PASSWORD set, run `python tests/reelrally.py` with Playwright and Chromium installed. CHROME may point to a browser executable. RALLY_URL overrides the base URL including the trailing slash. The tests simulate input. They cannot verify physical pairing or TV browser performance.

All graphics are drawn on Canvas. Lilita One is bundled under the SIL Open Font License in web/static/reelrally/OFL.txt.
