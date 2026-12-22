package server

import (
	"fmt"
	"io"
	"net/http"
	"regexp"
	"sync"
)

// Each listener serves one shared screen and its optional laptop input relay.
func (app *webApp) rallyMux() http.Handler {
	m := app.newMux()
	m.HandleFunc("GET /{$}", authenticated(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		if err := app.templates.ExecuteTemplate(w, "reelrally.html", nil); err != nil {
			http.Error(w, "template error", 500)
		}
	}))
	var mu sync.Mutex
	clients := map[chan string]bool{}
	valid := regexp.MustCompile("^[0-9]{1,3}(,[0-9]{1,3}){2}$")
	pads := authenticated(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "POST" {
			if r.Header.Get("X-Rally") != "1" {
				http.Error(w, "invalid", 403)
				return
			}
			b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 12))
			if err != nil || !valid.Match(b) {
				http.Error(w, "invalid", 400)
				return
			}
			mu.Lock()
			// A slow screen needs only the most recent controller state.
			for c := range clients {
				select {
				case <-c:
				default:
				}
				c <- string(b)
			}
			mu.Unlock()
			w.WriteHeader(204)
			return
		}
		f, ok := w.(http.Flusher)
		if !ok {
			http.Error(w, "stream unavailable", 500)
			return
		}
		w.Header().Set("Content-Type", "text/event-stream")
		w.Header().Set("Cache-Control", "no-store")
		c := make(chan string, 1)
		mu.Lock()
		clients[c] = true
		mu.Unlock()
		defer func() { mu.Lock(); delete(clients, c); mu.Unlock() }()
		fmt.Fprint(w, ": connected\n\n")
		f.Flush()
		for {
			select {
			case v := <-c:
				if _, err := fmt.Fprintf(w, "data: %s\n\n", v); err != nil {
					return
				}
				f.Flush()
			case <-r.Context().Done():
				return
			}
		}
	})
	m.HandleFunc("GET /pads", pads)
	m.HandleFunc("POST /pads", pads)
	return app.protect(m)
}
