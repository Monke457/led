// Sloppy Jalopy uses Breadlab without opening the display or the Critter database.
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
	addr := flag.String("addr", "127.0.0.1:8091", "Sloppy Jalopy listen address")

	flag.Parse()
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := breadlab.Run(ctx, breadlab.Config{RallyAddr: *addr}); err != nil {
		log.Fatal(err)
	}
}
