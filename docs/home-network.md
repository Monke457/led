# Share Breadlab over home Wi-Fi

This example hosts all three apps on the Linux laptop. The LED page controls
the laptop's virtual display by default. For physical LEDs, run the LED proxy
block on the Pi with its own reserved address and local LED backend instead.
Point only the LED record at the Pi and restrict its standalone listener too.

1. Reserve an IPv4 address for the laptop in the router. Use `ip -4 route`
   to identify the connected home subnet. Replace both sample addresses in
   [Caddyfile.example](Caddyfile.example). Keep the firewall restricted to
   the home network profile and subnet, allowing inbound TCP 443 there only.
   Keep direct backend ports closed to the network. Do not forward router
   ports or publish a tunnel. Stop the proxy when away from home because
   other Wi-Fi networks can reuse the same addresses.
2. Add three local A records in the router pointing at that reserved address.
   If the router lacks local records, use an always-on LAN resolver such as
   dnsmasq on the Pi and advertise it via DHCP. Example dnsmasq entries:

   ```ini
   host-record=led.home.arpa,192.168.1.50
   host-record=critter.home.arpa,192.168.1.50
   host-record=jalopy.home.arpa,192.168.1.50
   ```

   Clients must use that resolver. Some private DNS settings bypass it.
3. Run `go run ./cmd/breadlab` with the usual LED environment. For guests
   add `-critter-db ./guests.db` to keep your personal save separate.
4. Check for an existing HTTPS service with `sudo ss -ltnp 'sport = :443'`.
   Reuse its hostname routing and certificates if possible. Each certificate
   must cover its new name. Keep authentication on LED only. If using Caddy,
   merge the example into your configuration, keeping global options together.
   Validate the edited file with `caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile`
   before starting or reloading the service. The example assumes Caddy sees
   the client directly. A second proxy would change the source address it sees.
5. For `tls internal`, verify and trust the Caddy instance's public root
   certificate on each client. Never copy the private key. Check TV support
   first. If the TV cannot trust a private CA, use a domain you own with
   local DNS records and a publicly trusted certificate via DNS validation.
   This requires different hostnames. Keep the apps private.

## Check the result

From the phone on home Wi-Fi, open https://led.home.arpa/ in a private tab.
Expect a login challenge. Open https://critter.home.arpa/ and
https://jalopy.home.arpa/ without a login. Test a game action with a disposable
save and try the controller relay. Direct access to the laptop IP on 8080,
8090 and 8091 should fail from the phone. Check the firewall from a separate
guest network using the destination IP as well, since DNS failure alone
does not prove that access is blocked.
