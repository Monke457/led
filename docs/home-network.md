# Share games from a Linux laptop

The laptop runs the games. The matrix Pi keeps its own `cmd/led` and Caddy.
Neither the Pi nor access to the router is required for temporary sharing.
Use a trusted, non-isolated home Wi-Fi network. The laptop must stay awake.

## One terminal for mobile play

The combined Go launcher includes the Python sharing script. Use the repository
root as usual. Stop any old copy of the script first. The helper needs Linux,
Python 3.9+, `ip` (iproute2), the running Avahi daemon and Avahi utilities.
On Debian or Ubuntu, install missing packages once.

```sh
sudo apt install avahi-daemon avahi-utils
sudo systemctl start avahi-daemon
```

### Already playing by IP

Keep your existing game listen addresses. Breadlab automatically announces
each enabled game with an explicit private IPv4 or wildcard listen address.
For example, if your games already run on all interfaces on a trusted home LAN,
the following command also publishes names.

```sh
go run ./cmd/breadlab -led-addr="" -critter-addr=:8090 -rally-addr=:8091 -dungho-addr=:8092
```

- http://critter.local:8090/
- http://jalopy.local:8091/
- http://dungho.local:8092/

These are **plain HTTP** links. The helper does not open or restrict any game
ports in this mode. Wildcard addresses listen on every interface. Keep the
firewall scoped to your trusted LAN. The launcher skips local-only and
disabled games, and never advertises Breadwall. Use `-share=off` to keep IP
access without name announcements. A missing helper leaves the games running.

Each hostname has separate browser cookies. If your farm looks new on the
named URL, reopen the original IP link in the same browser to see its save.

### HTTPS with short links

Install Caddy 2 as well. Use the default loopback game listeners for this mode.

```sh
go run ./cmd/breadlab -led-addr="" -share=https
```

This publishes https://critter.local/, https://jalopy.local/ and
https://dungho.local/ with Caddy in the same terminal. If 443 is occupied
or requires elevated privileges, add `-share-port=8443` and use the printed URLs.
Run as your normal user. See [certificate trust](#certificate-trust) below.

### Troubleshooting names

- If multiple LANs are detected, use `ip -br -4 addr` and add
  `-share-interface=wlp2s0` with your Wi-Fi interface name.
- The helper checks the name mappings via Avahi on the laptop. To test from a
  phone in direct mode, open http://dungho.local:8092/health using your actual
  port. Expect `OK`. If the IP works but the name cannot resolve, check that the
  phone is on the same Wi-Fi, allows local network access and can use multicast
  DNS (UDP 5353). A VPN or isolated guest network can interfere.
- Stop with Ctrl+C to withdraw the published names. Restart after changing
  networks. The helper never changes router settings or system Caddy configuration.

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

## Certificate trust

Caddy creates local certificates. The laptop user running Caddy normally
has the public root at
`~/.local/share/caddy/pki/authorities/local/root.crt` (or under XDG_DATA_HOME).
Check its SHA-256 fingerprint on the laptop before trusting it on a client.
The script disables automatic trust installation. The Pi or a system Caddy
service may use a different CA. Never distribute a private key. If a TV
cannot trust this root or resolve .local, use the TV setup above.

## Network restrictions

- Check `ip -br -4 addr` and pick the home Wi-Fi interface with e.g.
  `--interface wlp2s0` for a manually started script or `-share-interface=wlp2s0` in Go. The script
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

Use [Caddyfile.example](Caddyfile.example) on the laptop with `-share=off`. Replace both sample addresses, merge with any existing
Caddy configuration and validate with
`caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile` before
reloading. If adding led.home.arpa, point that name at the Pi and add the
hostname to the Pi's own HTTPS configuration. Keep its authentication.
