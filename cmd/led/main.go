package main

import (
	"context"
	"flag"
	"log"
	"os"
	"os/signal"
	"sync"
	"syscall"

	"github.com/Monke457/led/internal/controller"
	"github.com/Monke457/led/internal/display"
	"github.com/Monke457/led/internal/server"
)

func main() {
	addr := flag.String("addr", "0.0.0.0:8080", "Breadwall listen address")
	critterAddr := flag.String("critter-addr", "0.0.0.0:8090", "Critter Chaos listen address (empty disables)")
	db := flag.String("critter-db", server.DefaultCritterDB(), "Critter Chaos SQLite save path")
	flag.Parse()

	v := &display.VirtualDisplay{}

	d, cleanup, err := createDisplay(v)
	if err != nil {
		log.Fatalf("Failed to initialise display: %v", err)
	}

	c := controller.New(d)

	ctx, stop := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)
	defer stop()

	var wg sync.WaitGroup

	wg.Add(1)
	go func() {
		defer wg.Done()
		c.Run(ctx)
	}()

	log.Printf("Starting Breadwall on %s", *addr)

	serverErr := make(chan error, 1)

	go func() {
		serverErr <- server.Run(ctx, *addr, *critterAddr, *db, c, v.Snapshot)
	}()

	select {
	case <-ctx.Done():
		log.Println("Shutdown requested")
		err = <-serverErr

	case err = <-serverErr:
		log.Printf("Server stopped: %v", err)
	}

	stop()
	wg.Wait()
	cleanup()

	if err != nil {
		log.Fatal(err)
	}

	log.Println("Breadwall stopped")
}
