package server

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"sync"
	"time"

	"github.com/Monke457/led/internal/critter"
)

type critterRun struct {
	Challenge critter.Challenge
	At        time.Time
}
type critterHandler struct {
	store *critter.Store
	mu    sync.Mutex
	runs  map[string]critterRun
}

// critterMux registers the game on its own listener, using the shared web
// infrastructure and the same authentication as the Breadwall games.
func (app *webApp) critterMux(s *critter.Store) http.Handler {
	t := app.templates
	a := &critterHandler{store: s, runs: map[string]critterRun{}}
	m := app.newMux()
	page := authenticated(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		if err := t.ExecuteTemplate(w, "critter.html", nil); err != nil {
			http.Error(w, "template error", 500)
		}
	})
	for _, path := range []string{"/{$}", "/arcade", "/hatchery", "/critterdex", "/expeditions"} {
		m.HandleFunc("GET "+path, page)
	}
	m.HandleFunc("GET /wallet", authenticated(func(w http.ResponseWriter, r *http.Request) {
		st, e := s.Get()
		if e != nil {
			http.Error(w, "Save unavailable", 500)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		t.ExecuteTemplate(w, "critter_wallet", st)
	}))
	m.HandleFunc("GET /api/state", authenticated(func(w http.ResponseWriter, r *http.Request) {
		st, e := s.Get()
		if e != nil {
			fail(w, e, 500)
			return
		}
		send(w, map[string]any{"state": st, "creatures": critter.Creatures, "routes": critter.MissionRoutes, "maxLevel": critter.MaxLevel, "trailLength": critter.TrailLength, "trailGames": critter.TrailGames(st.Expedition)})
	}))
	m.HandleFunc("POST /api/action", authenticated(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Content-Type") != "application/json" {
			fail(w, errors.New("JSON required"), 415)
			return
		}
		a.action(w, r)
	}))
	return app.protect(m)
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

type critterAction struct {
	Action, ID, Game, Token string
	Score, Level            int
	Team                    []string
	Expedition              bool
}

func (a *critterHandler) action(w http.ResponseWriter, r *http.Request) {
	var q critterAction
	if e := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&q); e != nil {
		fail(w, e, 400)
		return
	}
	var v critter.Result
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
	case "dispatch":
		v, e = a.store.Dispatch(q.ID, q.Team)
	case "claimMission":
		v, e = a.store.ClaimMission()
	case "expedition":
		v, e = a.store.Start()
	case "relic":
		v, e = a.store.Relic(q.ID)
	case "begin":
		st, err := a.store.Get()
		if err != nil {
			fail(w, err, 500)
			return
		}
		challenge, err := critter.ChallengeFor(st, q.Game, q.Level, q.Expedition)
		if err != nil {
			fail(w, err, 400)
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
		a.runs[token] = critterRun{challenge, time.Now()}
		a.mu.Unlock()
		send(w, map[string]any{"token": token, "challenge": challenge})
		return
	case "abandon":
		a.mu.Lock()
		rr, ok := a.runs[q.Token]
		delete(a.runs, q.Token)
		a.mu.Unlock()
		if ok && rr.Challenge.TrailStage > 0 {
			v, e = a.store.EndTrail(rr.Challenge)
		} else {
			send(w, map[string]bool{"ok": true})
			return
		}
	case "quitTrail":
		st, err := a.store.Get()
		if err != nil {
			e = err
			break
		}
		v, e = a.store.EndTrail(critter.Challenge{TrailStage: st.Expedition, TrailRun: st.TrailRun})

	case "finish":
		a.mu.Lock()
		rr, ok := a.runs[q.Token]
		delete(a.runs, q.Token)
		a.mu.Unlock()
		if !ok || time.Since(rr.At) > time.Hour {
			fail(w, errors.New("Run expired or already claimed"), 400)
			return
		}
		v, e = a.store.RewardChallenge(rr.Challenge, q.Score)
	default:
		e = errors.New("Unknown action")
	}
	if e != nil {
		fail(w, e, 400)
		return
	}
	send(w, v)
}
