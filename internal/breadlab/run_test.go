//go:build !rpi

package breadlab

import (
	"context"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func freeAddr(t *testing.T) string {
	t.Helper()
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	addr := l.Addr().String()
	l.Close()
	return addr
}
func TestNoApplications(t *testing.T) {
	if err := Run(context.Background(), Config{}); err == nil {
		t.Fatal("expected an error with no services enabled")
	}
}
func TestLifecycle(t *testing.T) {
	for _, mode := range []string{"combined", "led", "critter", "rally"} {
		t.Run(mode, func(t *testing.T) {
			db := filepath.Join(t.TempDir(), "save.db")
			cfg := Config{CritterDB: db}
			if mode == "combined" || mode == "led" {
				cfg.LEDAddr = freeAddr(t)
			}
			if mode == "combined" || mode == "critter" {
				cfg.CritterAddr = freeAddr(t)
			}
			if mode == "combined" || mode == "rally" {
				cfg.RallyAddr = freeAddr(t)
			}
			ctx, cancel := context.WithCancel(context.Background())
			defer cancel()
			done := make(chan error, 1)
			go func() { done <- Run(ctx, cfg) }()
			client := http.Client{Timeout: 200 * time.Millisecond}
			for _, addr := range []string{cfg.LEDAddr, cfg.CritterAddr, cfg.RallyAddr} {
				if addr == "" {
					continue
				}
				deadline := time.Now().Add(5 * time.Second)
				for {
					resp, err := client.Get("http://" + addr + "/health")
					if err == nil {
						resp.Body.Close()
						if resp.StatusCode != 200 {
							t.Fatalf("health: %d", resp.StatusCode)
						}
						break
					}
					select {
					case e := <-done:
						t.Fatalf("launcher exited: %v", e)
					default:
					}
					if time.Now().After(deadline) {
						t.Fatalf("listener did not start: %v", err)
					}
					time.Sleep(20 * time.Millisecond)
				}
			}
			if _, err := os.Stat(db); cfg.CritterAddr == "" && !os.IsNotExist(err) {
				t.Fatalf("%s opened SQLite: %v", mode, err)
			} else if cfg.CritterAddr != "" && err != nil {
				t.Fatalf("save missing: %v", err)
			}
			cancel()
			select {
			case err := <-done:
				if err != nil {
					t.Fatal(err)
				}
			case <-time.After(6 * time.Second):
				t.Fatal("shutdown timed out")
			}
			for _, addr := range []string{cfg.LEDAddr, cfg.CritterAddr, cfg.RallyAddr} {
				if addr == "" {
					continue
				}
				if l, err := net.Listen("tcp", addr); err != nil {
					t.Fatalf("listener not released: %v", err)
				} else {
					l.Close()
				}
			}
		})
	}
}
