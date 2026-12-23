// Breadlab is the development entry point: start all applications by default.
package main

import (
	"context"
	"flag"
	"log"
	"os"
	"os/signal"
	"syscall"

	"github.com/Monke457/led/internal/breadlab"
	"github.com/Monke457/led/internal/server"
)

func main() {
	var cfg breadlab.Config
	flag.StringVar(&cfg.LEDAddr, "led-addr", "127.0.0.1:8080", "Breadwall listen address (empty disables)")
	flag.StringVar(&cfg.CritterAddr, "critter-addr", breadlab.DefaultCritterAddr, "Critter Chaos listen address (empty disables)")
	flag.StringVar(&cfg.CritterDB, "critter-db", server.DefaultCritterDB(), "Critter Chaos SQLite save path")
	flag.StringVar(&cfg.RallyAddr, "rally-addr", breadlab.DefaultRallyAddr, "Sloppy Jalopy listen address (empty disables)")
	flag.StringVar(&cfg.DungAddr, "dungho-addr", breadlab.DefaultDungAddr, "Dung Ho! listen address (empty disables)")
	flag.StringVar(&cfg.DungDB, "dungho-db", breadlab.DefaultDungDB, "Dung Ho! SQLite save path")
	mode := flag.String("share", "auto", "auto advertises LAN game addresses via mDNS, https starts Avahi and Caddy, off disables sharing")
	iface := flag.String("share-interface", "", "select a trusted LAN interface for name sharing")
	port := flag.Int("share-port", 443, "Caddy HTTPS port with -share=https")
	flag.Parse()
	args, err := sharingArgs(cfg, *mode, *iface, *port)
	if err != nil {
		if *mode != "auto" {
			log.Fatal(err)
		}
		log.Printf("Automatic name sharing unavailable: %v", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx, cfg, args); err != nil {
		log.Fatal(err)
	}
}
