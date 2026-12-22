// Breadwall-only launcher, including production Raspberry Pi use.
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
	addr := flag.String("addr", breadlab.DefaultLEDAddr, "Breadwall listen address")
	flag.Parse()
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := breadlab.Run(ctx, breadlab.Config{LEDAddr: *addr}); err != nil {
		log.Fatal(err)
	}
}
