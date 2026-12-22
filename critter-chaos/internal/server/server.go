package server

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"github.com/Monke457/led/critter-chaos/internal/game"
	"github.com/Monke457/led/critter-chaos/web"
	"html/template"
	"net/http"
	"net/url"
	"sync"
	"time"
)

type run struct {
	Game  string
	Stage int
	At    time.Time
}
type server struct {
	store *game.Store
	t     *template.Template
	mu    sync.Mutex
	runs  map[string]run
}

func New(s *game.Store) (http.Handler, error) {
	t, e := template.ParseFS(web.Assets, "templates/*.html")
	if e != nil {
		return nil, e
	}
	a := &server{s, t, sync.Mutex{}, map[string]run{}}
	m := http.NewServeMux()
	m.Handle("GET /static/", http.FileServer(http.FS(web.Assets)))
	m.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		if err := t.ExecuteTemplate(w, "index.html", nil); err != nil {
			http.Error(w, "template error", 500)
		}
	})
	m.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("OK")) })
	m.HandleFunc("GET /wallet", func(w http.ResponseWriter, r *http.Request) {
		st, e := s.Get()
		if e != nil {
			http.Error(w, "Save unavailable", 500)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		t.ExecuteTemplate(w, "wallet", st)
	})
	m.HandleFunc("GET /api/state", func(w http.ResponseWriter, r *http.Request) {
		st, e := s.Get()
		if e != nil {
			fail(w, e, 500)
			return
		}
		send(w, map[string]any{"state": st, "creatures": game.Creatures})
	})
	m.HandleFunc("POST /api/action", a.action)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		if r.Method == "POST" {
			if r.Header.Get("Content-Type") != "application/json" {
				fail(w, errors.New("JSON required"), 415)
				return
			}
			if o := r.Header.Get("Origin"); o != "" {
				u, e := url.Parse(o)
				if e != nil || u.Host != r.Host {
					fail(w, errors.New("Cross-origin request denied"), 403)
					return
				}
			}
		}
		m.ServeHTTP(w, r)
	}), nil
}
func send(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(v)
}
func fail(w http.ResponseWriter, e error, status int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": e.Error()})
}

type action struct {
	Action, ID, Game, Token string
	Score                   int
	Expedition              bool
}

func (a *server) action(w http.ResponseWriter, r *http.Request) {
	var q action
	if e := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&q); e != nil {
		fail(w, e, 400)
		return
	}
	var v game.Result
	var e error
	switch q.Action {
	case "garden":
		v, e = a.store.ClaimGarden()
	case "hatch":
		v, e = a.store.Hatch()
	case "equip":
		v, e = a.store.Equip(q.ID)
	case "upgrade":
		v, e = a.store.Upgrade(q.ID)
	case "expedition":
		v, e = a.store.Start()
	case "relic":
		v, e = a.store.Relic(q.ID)
	case "begin":
		ok := false
		for _, g := range game.Games {
			if g == q.Game {
				ok = true
			}
		}
		if !ok {
			fail(w, errors.New("Invalid game"), 400)
			return
		}
		st, err := a.store.Get()
		if err != nil {
			fail(w, err, 500)
			return
		}
		if q.Expedition && (st.Expedition == 0 || len(st.Relics) != st.Expedition-1) {
			fail(w, errors.New("Choose a relic first"), 400)
			return
		}
		b := make([]byte, 16)
		if _, err = rand.Read(b); err != nil {
			fail(w, err, 500)
			return
		}
		token := hex.EncodeToString(b)
		a.mu.Lock()
		for k, v := range a.runs {
			if time.Since(v.At) > time.Hour {
				delete(a.runs, k)
			}
		}
		if len(a.runs) >= 1000 {
			a.mu.Unlock()
			fail(w, errors.New("Too many open runs"), 429)
			return
		}
		stage := 0
		if q.Expedition {
			stage = st.Expedition
		}
		a.runs[token] = run{q.Game, stage, time.Now()}
		a.mu.Unlock()
		send(w, map[string]string{"token": token})
		return
	case "abandon":
		a.mu.Lock()
		delete(a.runs, q.Token)
		a.mu.Unlock()
		send(w, map[string]bool{"ok": true})
		return
	case "finish":
		a.mu.Lock()
		rr, ok := a.runs[q.Token]
		delete(a.runs, q.Token)
		a.mu.Unlock()
		if !ok || time.Since(rr.At) > time.Hour {
			fail(w, errors.New("Run expired or already claimed"), 400)
			return
		}
		v, e = a.store.Reward(rr.Game, q.Score, rr.Stage)
	default:
		e = errors.New("Unknown action")
	}
	if e != nil {
		fail(w, e, 400)
		return
	}
	send(w, v)
}
