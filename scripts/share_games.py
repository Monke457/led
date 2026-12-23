"""Advertise Breadlab game names or run the temporary Caddy gateway. Linux, Python 3.9+."""
import argparse
import ipaddress
import json
import signal
import subprocess
import sys
import time

GAMES = {"critter.local": 8090, "jalopy.local": 8091, "dungho.local": 8092}
PRIVATE = tuple(map(ipaddress.ip_network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))


def addresses():
    data = subprocess.check_output(["ip", "-j", "-4", "addr", "show", "up"], timeout=5)
    for link in json.loads(data):
        for addr in link["addr_info"]:
            if addr["scope"] != "global":
                continue
            lan = ipaddress.IPv4Interface(f'{addr["local"]}/{addr["prefixlen"]}')
            if lan.network.prefixlen < 31 and any(lan.network.subnet_of(n) for n in PRIVATE):
                yield link["ifname"], lan


def config(lan, tv_only=False, port=443, games=GAMES):
    # Separate foreground instance. Never reload a system Caddy or install a CA.
    result = """{
\tadmin off
\tpersist_config off
\tskip_install_trust
\tauto_https disable_redirects
}
"""
    for name, backend in games.items():
        if tv_only and backend != 8091:
            continue
        site = f"http://{lan.ip}:8091" if tv_only else f"https://{name}:{port}"
        tls = "" if tv_only else "tls internal\n\t"
        result += f"""
{site} {{
\tbind {lan.ip}
\t{tls}@outside not remote_ip {lan.network}
\trespond @outside 403
\treverse_proxy 127.0.0.1:{backend}
}}
"""
    return result


def check_names(lan, games):
    """Avahi may rename a conflicting record while keeping the publisher alive."""
    for name in games:
        try:
            answer = subprocess.check_output(
                ["avahi-resolve-host-name", "-4", name], timeout=8, text=True)
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            sys.exit(f"Avahi could not resolve {name}. Check avahi-daemon and the publisher log.")
        if answer.split() != [name, str(lan.ip)]:
            sys.exit(f"Expected {name} at {lan.ip}, got {answer.strip()!r}. Check for a name conflict.")


def main():
    parser = argparse.ArgumentParser(prog="share_games.py", description=__doc__)
    parser.add_argument("--interface", help="select the trusted Wi-Fi interface if ambiguous")
    parser.add_argument("--address", type=ipaddress.IPv4Address, help="select the advertised private IPv4 address")
    parser.add_argument("--game", action="append", help="enabled game and port, e.g. dungho.local=8092")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--names-only", action="store_true",
                      help="advertise .local names for games already reachable by IP, without Caddy")
    mode.add_argument("--tv-only", action="store_true", help="HTTP race by IP, no DNS or CA")
    parser.add_argument("--port", type=int, default=443, help="HTTPS port, e.g. 8443")
    parser.add_argument("--print-config", action="store_true", help="preview without serving")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535 or ((args.tv_only or args.names_only) and args.port != 443):
        parser.error("--port requires HTTPS and a valid TCP port")
    if args.names_only and args.print_config:
        parser.error("--names-only does not use a Caddyfile")
    games = {} if args.game else GAMES
    for entry in args.game or []:
        name, _, port = entry.partition("=")
        if name not in GAMES or not port.isdecimal() or not 1 <= int(port) <= 65535:
            parser.error(f"Invalid game or port: {entry}")
        games[name] = int(port)
    if args.game and args.tv_only:
        parser.error("--tv-only uses the default race port")
    choices = [(dev, addr) for dev, addr in addresses()
               if (not args.interface or dev == args.interface)
               and (not args.address or addr.ip == args.address)]
    if len(choices) != 1:
        parser.error("Select one private LAN with -share-interface in Breadlab or --interface here. "
                     f"Check ip -br -4 addr. Found {choices}")
    dev, lan = choices[0]
    cfg = None if args.names_only else config(lan, args.tv_only, args.port, games)
    if args.print_config:
        print(cfg)
        return
    if args.names_only:
        print(f"Advertising {lan.ip} ({dev}). Existing port and firewall settings stay unchanged.", flush=True)
    else:
        print(f"Sharing on {dev} at {lan.ip}, clients restricted to {lan.network}", flush=True)
    children = []
    try:
        if not args.tv_only:
            for name in games:
                children.append(subprocess.Popen(["avahi-publish", "-a", "-R", name, str(lan.ip)]))
            check_names(lan, games)
            if any(child.poll() is not None for child in children):
                sys.exit("An Avahi publisher stopped. Check for an existing copy of the sharing helper.")
        if cfg is not None:
            proxy = subprocess.Popen(["caddy", "run", "--config", "-", "--adapter", "caddyfile"],
                                     stdin=subprocess.PIPE, text=True)
            children.append(proxy)
            proxy.stdin.write(cfg)
            proxy.stdin.close()
        if args.names_only:
            print("Names verified on this laptop. Keep this terminal open. Direct HTTP links:", flush=True)
            for name, port in games.items():
                print(f"http://{name}:{port}/", flush=True)
        elif args.tv_only:
            print(f"TV (unencrypted)  http://{lan.ip}:8091/", flush=True)
        else:
            suffix = "" if args.port == 443 else f":{args.port}"
            for name in games:
                print(f"https://{name}{suffix}/", flush=True)
        while True:
            time.sleep(2)
            for child in children:
                if child.poll() is not None:
                    sys.exit(f"{child.args[0]} stopped. Check the log above.")
            if (dev, lan) not in addresses():
                sys.exit("Network changed. Restart sharing on the trusted LAN.")
    finally:
        for child in reversed(children):
            if child.poll() is None:
                child.terminate()
        for child in reversed(children):
            try:
                child.wait(timeout=2)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait()


def stop(signum, frame):
    # Both the terminal and the Go parent can signal us on Ctrl+C.
    signal.signal(signal.SIGINT, signal.SIG_IGN)
    signal.signal(signal.SIGTERM, signal.SIG_IGN)
    raise KeyboardInterrupt


if __name__ == "__main__":
    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)
    try:
        main()
    except KeyboardInterrupt:
        pass
    except FileNotFoundError as exc:
        if exc.filename in ("avahi-publish", "avahi-resolve-host-name"):
            sys.exit("Install avahi-utils and avahi-daemon and start the Avahi daemon.")
        sys.exit(str(exc))
    except (OSError, subprocess.SubprocessError) as exc:
        sys.exit(str(exc))
