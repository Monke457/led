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

// webApp is the common web infrastructure. Both listeners use the exact same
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
func authenticated(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if requireAuth(w, r) {
			h(w, r)
		}
	}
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

func serve(ctx context.Context, configs ...listenerConfig) error {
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

// Run serves Breadwall and Critter Chaos from one process on separate ports.
// An empty critterAddr disables the optional game listener.
func Run(ctx context.Context, addr, critterAddr, dbPath string, c *controller.Controller, snapshot func() [display.Width * display.Height]display.Pixel) error {
	app, err := newWebApp()
	if err != nil {
		return err
	}
	configs := []listenerConfig{{addr, app.breadwallMux(c, snapshot)}}
	if critterAddr != "" {
		store, err := critter.Open(dbPath)
		if err != nil {
			return fmt.Errorf("open Critter Chaos save: %w", err)
		}
		defer store.Close()
		log.Printf("Critter Chaos SQLite save: %s", dbPath)
		configs = append(configs, listenerConfig{critterAddr, app.critterMux(store)})
	}
	return serve(ctx, configs...)
}

// RunCritter is a lightweight launcher for laptop play when the LED controller
// is not wanted. It uses precisely the same server package, routes and auth.
func RunCritter(ctx context.Context, addr, dbPath string) error {
	app, err := newWebApp()
	if err != nil {
		return err
	}
	store, err := critter.Open(dbPath)
	if err != nil {
		return err
	}
	defer store.Close()
	log.Printf("Critter Chaos SQLite save: %s", dbPath)
	return serve(ctx, listenerConfig{addr, app.critterMux(store)})
}
