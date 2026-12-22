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
	flag.StringVar(&cfg.LEDAddr, "led-addr", breadlab.DefaultLEDAddr, "Breadwall listen address (empty disables)")
	flag.StringVar(&cfg.CritterAddr, "critter-addr", breadlab.DefaultCritterAddr, "Critter Chaos listen address (empty disables)")
	flag.StringVar(&cfg.CritterDB, "critter-db", server.DefaultCritterDB(), "Critter Chaos SQLite save path")
	flag.StringVar(&cfg.RallyAddr, "rally-addr", breadlab.DefaultRallyAddr, "Sloppy Jalopy listen address (empty disables)")
	flag.Parse()

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := breadlab.Run(ctx, cfg); err != nil {
		log.Fatal(err)
	}
}
