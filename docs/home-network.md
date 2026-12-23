# Share games from a Linux laptop

The laptop runs the games. The matrix Pi keeps its own `cmd/led` and Caddy.
Neither the Pi nor access to the router is required for temporary sharing.
Use a trusted, non-isolated home Wi-Fi network. The laptop must stay awake.

## Quick TV setup

Install Caddy 2 and Python 3.9+ on the laptop. From the repository root,
start the race in one terminal and share it in a second terminal.

```sh
go run ./cmd/reelrally
```

```sh
python3 scripts/share_games.py --tv-only
```

Open the printed http:// address on the TV. This is an opt-in unencrypted
race-only connection by IPv4, with no certificate or DNS setup. Caddy binds
the Wi-Fi address on 8091 while Go listens on 127.0.0.1:8091. For controllers
paired to the laptop, open http://localhost:8091/?relay there and leave the
tab in the foreground. See [controls](reelrally.md). Anyone on the permitted
subnet can send inputs. Ctrl+C in the sharing terminal ends LAN access.

## HTTPS with friendly names

Use these commands instead of the two above. Keep one copy of each game
running. Install the Avahi daemon and utilities on the laptop and ensure
the daemon is running. On Debian-based systems the packages are
`avahi-daemon` and `avahi-utils`.

```sh
# Terminal 1. Each browser gets a separate Critter save.
go run ./cmd/breadlab -led-addr=""

# Terminal 2
python3 scripts/share_games.py
```

The script advertises https://critter.local/, https://jalopy.local/ and https://dungho.local/
via multicast DNS and starts a foreground Caddy proxy. There are no changes
to system DNS, system Caddy configuration or router settings. Clients must
support mDNS and allow multicast on this network. If 443 is occupied or
requires elevated privileges, use `--port 8443` and the printed URLs.
Run as your normal user. Use `--print-config` to inspect the Caddyfile.

Caddy creates local certificates. The laptop user running Caddy normally
has the public root at
`~/.local/share/caddy/pki/authorities/local/root.crt` (or under XDG_DATA_HOME).
Check its SHA-256 fingerprint on the laptop before trusting it on a client.
The script disables automatic trust installation. The Pi or a system Caddy
service may use a different CA. Never distribute a private key. If a TV
cannot trust this root or resolve .local, use the TV setup above.

## Network restrictions

- Check `ip -br -4 addr` and pick the home Wi-Fi interface with e.g.
  `--interface wlp2s0` if multiple private addresses exist. The script
  requires a single matching RFC 1918 subnet. It monitors the selected
  address and stops if it disappears. Stop sharing before leaving home.
  A subnet alone does not identify a trusted network.
- Keep the firewall scoped to home Wi-Fi. Allow the chosen TCP port from
  the home subnet and multicast DNS (UDP 5353) for friendly names.
  Do not forward router ports. Avoid guest Wi-Fi with client isolation.
- Caddy checks the direct peer. Keep the Go defaults and do not put a
  tunnel or another proxy in front of this setup. The TV option exposes
  only the race. The HTTPS option includes [Critter profiles](critter-profiles.md).
- Verify all three games open without a login and /admin returns 404.
  In HTTPS mode the raw laptop IP on ports 8090, 8091 and 8092 should be
  unreachable from another device. The Pi LED login should be unchanged.

## Optional permanent DNS

For clients without mDNS, reserve the laptop's IPv4 address in the router.
If it supports local DNS records, point critter.home.arpa, jalopy.home.arpa and dungho.home.arpa
at that address. Otherwise use a LAN resolver advertised via DHCP. Example
dnsmasq records on an existing resolver follow.

```ini
host-record=critter.home.arpa,192.168.1.50
host-record=dungho.home.arpa,192.168.1.50
host-record=jalopy.home.arpa,192.168.1.50
```

Use [Caddyfile.example](Caddyfile.example) on the laptop instead of the
temporary script. Replace both sample addresses, merge with any existing
Caddy configuration and validate with
`caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile` before
reloading. If adding led.home.arpa, point that name at the Pi and add the
hostname to the Pi's own HTTPS configuration. Keep its authentication.
