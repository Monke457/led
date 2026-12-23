// Package breadlab coordinates the applications that are enabled for a process.
// The individual command launchers use the same coordinator as cmd/breadlab.
package breadlab

import (
	"context"
	"errors"
	"fmt"

	"github.com/Monke457/led/internal/breadwall"
	"github.com/Monke457/led/internal/server"
)

const (
	DefaultLEDAddr     = "0.0.0.0:8080"
	DefaultCritterAddr = "127.0.0.1:8090"
	DefaultDungAddr    = "127.0.0.1:8092"
	DefaultDungDB      = "dungho.db"
	DefaultRallyAddr   = "127.0.0.1:8091"
)

// Empty addresses disable that application entirely.
type Config struct {
	OnListening      func()
	LEDAddr          string
	CritterAddr      string
	CritterDB        string
	RallyAddr        string
	DungAddr, DungDB string
}

func Run(ctx context.Context, cfg Config) error {
	if cfg.LEDAddr == "" && cfg.CritterAddr == "" && cfg.RallyAddr == "" && cfg.DungAddr == "" {
		return errors.New("enable at least one application")
	}
	runCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	services := server.Config{OnListening: cfg.OnListening}
	if cfg.LEDAddr != "" {
		wall, err := breadwall.Open()
		if err != nil {
			return fmt.Errorf("initialize Breadwall display: %w", err)
		}
		done := make(chan struct{})
		go func() { defer close(done); wall.Run(runCtx) }()
		defer func() { cancel(); <-done; wall.Close() }()
		services.Breadwall = &server.BreadwallConfig{
			Addr: cfg.LEDAddr, Controller: wall.Controller, Snapshot: wall.Snapshot,
		}
	}
	if cfg.CritterAddr != "" {
		db := cfg.CritterDB
		if db == "" {
			db = server.DefaultCritterDB()
		}
		services.Critter = &server.CritterConfig{Addr: cfg.CritterAddr, DBPath: db}
	}
	if cfg.RallyAddr != "" {
		services.Rally = &server.RallyConfig{Addr: cfg.RallyAddr}
	}
	if cfg.DungAddr != "" {
		if cfg.DungDB == "" {
			cfg.DungDB = DefaultDungDB
		}
		services.Dung = &server.DungConfig{Addr: cfg.DungAddr, DBPath: cfg.DungDB}
	}
	return server.Run(runCtx, services)
}
