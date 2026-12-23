"""Run from the repository root with python3 -m unittest discover -s tests."""
import ipaddress
import json
import shutil
import subprocess
import unittest
from unittest.mock import patch

from scripts import share_games as share


class SharingTests(unittest.TestCase):
    lan = ipaddress.IPv4Interface("192.168.17.43/23")

    def test_network_selection(self):
        ips = ["127.0.0.1/8", "192.168.17.43/23", "172.16.0.3/32",
               "203.0.113.2/24", "10.1.2.3/7", "10.2.3.4/24"]
        links = [{"ifname": f"dev{i}", "addr_info": [
            {"scope": "global", "local": ip.split("/")[0], "prefixlen": int(ip.split("/")[1])}
        ]} for i, ip in enumerate(ips)]
        with patch("subprocess.check_output", return_value=json.dumps(links)):
            self.assertEqual(list(share.addresses()), [
                ("dev1", self.lan), ("dev5", ipaddress.IPv4Interface(ips[-1]))])
            with patch("sys.argv", ["share_games"]), patch("sys.stderr"), self.assertRaises(SystemExit):
                share.main()

    def test_name_verification(self):
        games = {"dungho.local": 8092}
        with patch("subprocess.check_output", return_value="dungho.local\t192.168.17.43\n") as resolve:
            share.check_names(self.lan, games)
            resolve.assert_called_once_with(["avahi-resolve-host-name", "-4", "dungho.local"],
                                            timeout=8, text=True)
        with patch("subprocess.check_output", return_value="dungho.local\t192.168.17.99\n"):
            with self.assertRaisesRegex(SystemExit, "name conflict"):
                share.check_names(self.lan, games)

    def test_config_for_enabled_game_only(self):
        cfg = share.config(self.lan, port=8443, games={"dungho.local": 9999})
        self.assertIn("https://dungho.local:8443", cfg)
        self.assertIn("reverse_proxy 127.0.0.1:9999", cfg)
        self.assertNotIn("critter.local", cfg)
        self.assertNotIn("jalopy.local", cfg)

    def test_reject_unknown_game_names(self):
        with patch("sys.argv", ["share_games", "--game", "led.local=8080"]), patch("sys.stderr"):
            with self.assertRaises(SystemExit):
                share.main()

    def test_routes(self):
        for tv in (True, False):
            cfg = share.config(self.lan, tv)
            self.assertNotIn("8080", cfg)
            self.assertIn("bind 192.168.17.43", cfg)
            self.assertIn("not remote_ip 192.168.16.0/23", cfg)
            self.assertIn("respond @outside 403", cfg)
            self.assertIn("reverse_proxy 127.0.0.1:8091", cfg)
            self.assertEqual("https://dungho.local:443" in cfg, not tv)
            self.assertEqual("reverse_proxy 127.0.0.1:8092" in cfg, not tv)
            self.assertEqual("8090" in cfg, not tv)
            self.assertEqual("tls internal" in cfg, not tv)
            self.assertEqual("http://192.168.17.43:8091" in cfg, tv)

    @unittest.skipUnless(shutil.which("caddy"), "Caddy is optional")
    def test_caddy_syntax(self):
        for tv in (True, False):
            subprocess.run(["caddy", "adapt", "--config", "-", "--adapter", "caddyfile"],
                           input=share.config(self.lan, tv), text=True,
                           stdout=subprocess.DEVNULL, check=True)
