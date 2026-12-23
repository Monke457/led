package main

import (
	"context"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/Monke457/led/internal/breadlab"
)

func TestGameSharing(t *testing.T) {
	local := breadlab.Config{LEDAddr: "0.0.0.0:8080", CritterAddr: breadlab.DefaultCritterAddr, RallyAddr: breadlab.DefaultRallyAddr, DungAddr: breadlab.DefaultDungAddr}
	direct := breadlab.Config{LEDAddr: local.LEDAddr, CritterAddr: ":8090", RallyAddr: "0.0.0.0:8091", DungAddr: ":8092"}
	mixed := breadlab.Config{CritterAddr: breadlab.DefaultCritterAddr, DungAddr: "192.168.1.44:9080"}
	for _, tc := range []struct {
		name        string
		cfg         breadlab.Config
		mode, iface string
		port        int
		want        string
	}{
		{"local only", local, "auto", "", 443, ""},
		{"off", direct, "off", "", 443, ""},
		{"lan addresses", direct, "auto", "", 443, "--game critter.local=8090 --game jalopy.local=8091 --game dungho.local=8092 --names-only"},
		{"one lan game", mixed, "auto", "wlan0", 443, "--game dungho.local=9080 --names-only --address 192.168.1.44 --interface wlan0"},
		{"https", local, "https", "", 8443, "--game critter.local=8090 --game jalopy.local=8091 --game dungho.local=8092 --port 8443"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, err := sharingArgs(tc.cfg, tc.mode, tc.iface, tc.port)
			if err != nil || !slices.Equal(got, strings.Fields(tc.want)) {
				t.Fatalf("args %q, err %v", got, err)
			}
		})
	}
	if _, err := sharingArgs(direct, "https", "", 443); err == nil {
		t.Fatal("Caddy should require loopback upstreams")
	}
}

// Exercise the embedded Python helper and lifecycle with simulated Linux
// address and Avahi utilities. No system service or LAN access is required.
func TestNameHelperLifecycle(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("needs Python 3")
	}
	dir := t.TempDir()
	t.Setenv("PATH", dir+string(os.PathListSeparator)+os.Getenv("PATH"))
	t.Setenv("TRACE", filepath.Join(dir, "trace"))
	for name, script := range map[string]string{
		"ip":                      `echo '[{"ifname":"wlan0","addr_info":[{"scope":"global","local":"192.168.1.33","prefixlen":24}]}]'`,
		"avahi-resolve-host-name": `echo "$2 192.168.1.33"`,
		"avahi-publish": `trap 'echo stopped >>"$TRACE"; exit 0' TERM
echo "$*" >>"$TRACE"
while true; do sleep 0.1; done`,
		"caddy": `echo unexpected-caddy >>"$TRACE"`,
	} {
		if err := os.WriteFile(filepath.Join(dir, name), []byte("#!/bin/sh\n"+script+"\n"), 0755); err != nil {
			t.Fatal(err)
		}
	}
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	addr := l.Addr().String()
	l.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 6*time.Second)
	defer cancel()
	done := make(chan error, 1)
	go func() {
		done <- run(ctx, breadlab.Config{RallyAddr: addr}, []string{"--names-only", "--game", "jalopy.local=8091"})
	}()
	trace := func() string { data, _ := os.ReadFile(os.Getenv("TRACE")); return string(data) }
	for !strings.Contains(trace(), "jalopy.local") && ctx.Err() == nil {
		time.Sleep(20 * time.Millisecond)
	}
	req, err := http.NewRequestWithContext(ctx, "GET", "http://"+addr+"/health", nil)
	if err != nil {
		t.Fatal(err)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != 200 {
		t.Fatal(res.StatusCode)
	}
	cancel()
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	if got := trace(); got != "-a -R jalopy.local 192.168.1.33\nstopped\n" {
		t.Fatalf("helper trace %q", got)
	}
}
