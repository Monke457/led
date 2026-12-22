// Critter Chaos-only launcher; no LED controller or hardware is initialized.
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
	addr := flag.String("addr", "127.0.0.1:8090", "Critter Chaos listen address")
	db := flag.String("db", server.DefaultCritterDB(), "SQLite save path")
	flag.Parse()
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := breadlab.Run(ctx, breadlab.Config{CritterAddr: *addr, CritterDB: *db}); err != nil {
		log.Fatal(err)
	}
}
