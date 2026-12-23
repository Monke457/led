package server

import (
	"context"
	"errors"
	"fmt"
	"html/template"
	"log"
	"net"
	"net/http"
	"os"
	"time"

	"github.com/Monke457/led/internal/controller"
	"github.com/Monke457/led/internal/critter"
	"github.com/Monke457/led/internal/display"
	"github.com/Monke457/led/web"
)

// webApp is the common web infrastructure. All listeners use the exact same
// parsed embedded templates, local assets, health route and origin middleware.
type webApp struct{ templates *template.Template }

func newWebApp() (*webApp, error) {
	t, err := template.ParseFS(web.Assets, "templates/*.html")
	if err != nil {
		return nil, err
	}
	return &webApp{templates: t}, nil
}
func (app *webApp) newMux() *http.ServeMux {
	m := http.NewServeMux()
	m.Handle("GET /static/", http.FileServer(http.FS(web.Assets)))
	m.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		if _, err := w.Write([]byte("OK")); err != nil {
			log.Printf("Failed to write health response: %v", err)
		}
	})
	return m
}
func (app *webApp) protect(m *http.ServeMux) http.Handler {
	return http.NewCrossOriginProtection().Handler(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		m.ServeHTTP(w, r)
	}))
}

// DefaultCritterDB keeps existing local saves intact when switching from v0.1.
func DefaultCritterDB() string {
	const current = "critter.db"
	const legacy = "critter-chaos/critter.db"
	if _, err := os.Stat(current); errors.Is(err, os.ErrNotExist) {
		if _, err = os.Stat(legacy); err == nil {
			return legacy
		}
	}
	return current
}

type listenerConfig struct {
	addr    string
	handler http.Handler
}

func serve(ctx context.Context, onListening func(), configs ...listenerConfig) error {
	// Bind all listeners before starting any, so a port collision cannot leave a
	// partial server running.
	servers := make([]*http.Server, 0, len(configs))
	listeners := make([]net.Listener, 0, len(configs))
	for _, cfg := range configs {
		l, err := net.Listen("tcp", cfg.addr)
		if err != nil {
			for _, l := range listeners {
				l.Close()
			}
			return fmt.Errorf("listen on %s: %w", cfg.addr, err)
		}
		listeners = append(listeners, l)
		servers = append(servers, &http.Server{Addr: cfg.addr, Handler: cfg.handler, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 60 * time.Second, BaseContext: func(net.Listener) context.Context { return ctx }})
	}
	errs := make(chan error, len(servers))
	for i, s := range servers {
		log.Printf("Web listener: http://%s", listeners[i].Addr())
		go func(s *http.Server, l net.Listener) { errs <- s.Serve(l) }(s, listeners[i])
	}
	if onListening != nil {
		onListening()
	}
	var result error
	select {
	case <-ctx.Done():
	case err := <-errs:
		if !errors.Is(err, http.ErrServerClosed) {
			result = err
		}
	}
	shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	for _, s := range servers {
		if err := s.Shutdown(shutdown); err != nil {
			s.Close()
			if result == nil {
				result = err
			}
		}
	}
	return result
}

// BreadwallConfig is the HTTP attachment for an initialized LED service.
type BreadwallConfig struct {
	Addr       string
	Controller *controller.Controller
	Snapshot   func() [display.Width * display.Height]display.Pixel
}

// CritterConfig is the HTTP attachment for a game service.
type CritterConfig struct {
	Addr   string
	DBPath string
}

// RallyConfig attaches the local multiplayer racer.
type RallyConfig struct{ Addr string }

// Config selects the independent listeners. No service is mandatory.
type Config struct {
	// OnListening is called once after every enabled listener has bound.
	OnListening func()
	Breadwall   *BreadwallConfig
	Critter     *CritterConfig
	Rally       *RallyConfig
	Dung        *DungConfig
}

// Run hosts the selected applications using a single shared webApp. It does
// not initialize LED hardware or choose which applications are enabled.
func Run(ctx context.Context, cfg Config) error {
	if cfg.Breadwall == nil && cfg.Critter == nil && cfg.Rally == nil && cfg.Dung == nil {
		return errors.New("no web services configured")
	}
	app, err := newWebApp()
	if err != nil {
		return err
	}
	var listeners []listenerConfig
	if wall := cfg.Breadwall; wall != nil {
		if wall.Addr == "" || wall.Controller == nil || wall.Snapshot == nil {
			return errors.New("invalid Breadwall configuration")
		}
		listeners = append(listeners, listenerConfig{wall.Addr, app.breadwallMux(wall.Controller, wall.Snapshot)})
	}
	if game := cfg.Critter; game != nil {
		if game.Addr == "" || game.DBPath == "" {
			return errors.New("invalid Critter Chaos configuration")
		}
		store, err := critter.Open(game.DBPath)
		if err != nil {
			return fmt.Errorf("open Critter Chaos save: %w", err)
		}
		defer store.Close()
		log.Printf("Critter Chaos SQLite save: %s", game.DBPath)
		listeners = append(listeners, listenerConfig{game.Addr, app.critterMux(store)})
	}
	if race := cfg.Rally; race != nil {
		if race.Addr == "" {
			return errors.New("invalid Sloppy Jalopy configuration")
		}
		listeners = append(listeners, listenerConfig{race.Addr, app.rallyMux()})
	}
	if game := cfg.Dung; game != nil {
		if game.Addr == "" || game.DBPath == "" {
			return errors.New("invalid Dung Ho configuration")
		}
		db, err := openFarm(game.DBPath)
		if err != nil {
			return fmt.Errorf("open Dung Ho save: %w", err)
		}
		defer db.Close()
		listeners = append(listeners, listenerConfig{game.Addr, app.dungMux(db)})
	}
	return serve(ctx, cfg.OnListening, listeners...)
}
