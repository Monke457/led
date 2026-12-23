// Critter Chaos-only launcher; no LED controller or hardware is initialized.
package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"os/signal"
	"syscall"

	"github.com/Monke457/led/internal/breadlab"
	"github.com/Monke457/led/internal/critter"
	"github.com/Monke457/led/internal/server"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8090", "Critter Chaos listen address")
	db := flag.String("db", server.DefaultCritterDB(), "SQLite save path")
	legacy := flag.Bool("legacy-key", false, "replace the recovery key for the migrated single save and exit")
	flag.Parse()
	if *legacy {
		if _, err := os.Stat(*db); err != nil {
			log.Fatal(err)
		}
		store, err := critter.Open(*db)
		if err != nil {
			log.Fatal(err)
		}
		key, err := store.LegacyKey()
		store.Close()
		if err != nil {
			log.Fatal(err)
		}
		fmt.Println("Private recovery key for the original save (replaces any previous key):", key)
		return
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := breadlab.Run(ctx, breadlab.Config{CritterAddr: *addr, CritterDB: *db}); err != nil {
		log.Fatal(err)
	}
}
