package main

import (
	"context"
	"fmt"
	"log"
	"net"
	"os"
	"os/exec"
	"strconv"
	"syscall"
	"time"

	"github.com/Monke457/led/internal/breadlab"
	"github.com/Monke457/led/scripts"
)

// Auto only advertises IPv4 listeners that the user already opened to the
// network. The HTTPS proxy is opt-in and only targets loopback listeners.
func sharingArgs(cfg breadlab.Config, mode, iface string, port int) ([]string, error) {
	if mode == "off" {
		return nil, nil
	}
	if mode != "auto" && mode != "https" {
		return nil, fmt.Errorf("use -share=auto, https or off")
	}
	if port < 1 || port > 65535 || (port != 443 && mode != "https") {
		return nil, fmt.Errorf("-share-port requires -share=https and a valid port")
	}
	var args []string
	var selectedIP string
	for _, g := range []struct{ name, addr string }{
		{"critter.local", cfg.CritterAddr}, {"jalopy.local", cfg.RallyAddr}, {"dungho.local", cfg.DungAddr},
	} {
		if g.addr == "" {
			continue
		}
		host, p, err := net.SplitHostPort(g.addr)
		if err != nil {
			return nil, err
		}
		n, err := strconv.Atoi(p)
		if mode == "auto" && (err != nil || n == 0) {
			continue
		}
		if err != nil || n <= 0 || n > 65535 {
			return nil, fmt.Errorf("use a fixed numeric game port for %s", g.name)
		}
		if mode == "https" {
			if host != "127.0.0.1" {
				return nil, fmt.Errorf("-share=https needs default 127.0.0.1 listeners, remove the game address overrides")
			}
		} else {
			ip := net.ParseIP(host)
			if host != "" && host != "0.0.0.0" {
				if ip.To4() == nil || !ip.IsPrivate() {
					continue
				}
				if selectedIP != "" && selectedIP != host {
					return nil, fmt.Errorf("game listeners use different LAN addresses")
				}
				selectedIP = host
			}
		}
		args = append(args, "--game", g.name+"="+p)
	}
	if len(args) == 0 {
		return nil, nil
	}
	if mode == "auto" {
		args = append(args, "--names-only")
	} else {
		args = append(args, "--port", strconv.Itoa(port))
	}
	if selectedIP != "" {
		args = append(args, "--address", selectedIP)
	}
	if iface != "" {
		args = append(args, "--interface", iface)
	}
	return args, nil
}

func run(ctx context.Context, cfg breadlab.Config, args []string) error {
	if len(args) == 0 {
		return breadlab.Run(ctx, cfg)
	}
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	var done chan struct{}
	cfg.OnListening = func() {
		cmd := exec.CommandContext(ctx, "python3", append([]string{"-I", "-c", scripts.ShareGames}, args...)...)
		cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
		// Allow the helper's finally block to withdraw all names and stop Caddy.
		cmd.Cancel = func() error { return cmd.Process.Signal(syscall.SIGTERM) }
		cmd.WaitDelay = 10 * time.Second
		if err := cmd.Start(); err != nil {
			log.Printf("Name sharing unavailable (%v). Games are still running.", err)
			return
		}
		done = make(chan struct{})
		go func() {
			defer close(done)
			err := cmd.Wait()
			if ctx.Err() == nil {
				log.Printf("Name sharing stopped (%v). Games are still running.", err)
			}
		}()
	}
	err := breadlab.Run(ctx, cfg)
	cancel()
	if done != nil {
		<-done
	}
	return err
}
