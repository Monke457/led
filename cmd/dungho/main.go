// Dung Ho! uses Breadlab without opening the display or the Critter database.
package main

import (
	"context"
	"flag"
	"log"
	"os"
	"os/signal"
	"syscall"

	"github.com/Monke457/led/internal/breadlab"
)

func main() {
	addr := flag.String("addr", breadlab.DefaultDungAddr, "Dung Ho! listen address")

	db := flag.String("db", breadlab.DefaultDungDB, "Dung Ho! save path")
	flag.Parse()
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := breadlab.Run(ctx, breadlab.Config{DungAddr: *addr, DungDB: *db}); err != nil {
		log.Fatal(err)
	}
}
