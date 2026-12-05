package main

import (
	"context"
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

    log.Println("Starting Breadwall on port 8080")

	serverErr := make(chan error, 1)

	go func() {
		//serverErr <- server.Run("127.0.0.1:8080", c, v.Snapshot)
		serverErr <- server.Run("0.0.0.0:8080", c, v.Snapshot)
	}()

	select {
	case <-ctx.Done():
		log.Println("Shutdown requested")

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
