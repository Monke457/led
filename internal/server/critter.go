package server

import (
	"crypto/rand"
	"database/sql"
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
	Player    int64
}
type critterHandler struct {
	mu   sync.Mutex
	runs map[string]critterRun
}

// critterMux registers the game on its own listener, using the shared web
// infrastructure without requiring Breadwall credentials.
func (app *webApp) critterMux(s *critter.Store) http.Handler {
	t := app.templates
	a := &critterHandler{runs: map[string]critterRun{}}
	m := app.newMux()
	page := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		_, err := s.Session(sessionToken(r))
		if errors.Is(err, sql.ErrNoRows) {
			_, err = join(w, r, s, nil)
		}
		if err != nil {
			http.Error(w, "Save unavailable", 500)
			return
		}
		if err := t.ExecuteTemplate(w, "critter.html", nil); err != nil {
			http.Error(w, "template error", 500)
		}
	}
	for _, path := range []string{"/{$}", "/arcade", "/hatchery", "/critterdex", "/expeditions"} {
		m.HandleFunc("GET "+path, page)
	}
	m.HandleFunc("GET /wallet", withPlayer(s, func(w http.ResponseWriter, r *http.Request, s *critter.Store) {
		st, e := s.Get()
		if e != nil {
			http.Error(w, "Save unavailable", 500)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		t.ExecuteTemplate(w, "critter_wallet", st)
	}))
	m.HandleFunc("GET /api/state", withPlayer(s, func(w http.ResponseWriter, r *http.Request, s *critter.Store) {
		st, e := s.Get()
		if e != nil {
			fail(w, e, 500)
			return
		}
		hasKey, err := s.HasKey()
		if err != nil {
			fail(w, errors.New("Profile unavailable"), 500)
			return
		}
		send(w, map[string]any{"player": s.PlayerID(), "hasKey": hasKey, "state": st, "creatures": critter.Creatures, "routes": critter.MissionRoutes, "maxLevel": critter.MaxLevel, "trailLength": critter.TrailLength, "trailGames": critter.TrailGames(st.Expedition)})
	}))
	m.HandleFunc("POST /api/action", withPlayer(s, func(w http.ResponseWriter, r *http.Request, s *critter.Store) {
		a.action(w, r, s)
	}))
	m.HandleFunc("POST /api/profile", withPlayer(s, profileAction))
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

func (a *critterHandler) action(w http.ResponseWriter, r *http.Request, store *critter.Store) {
	var q critterAction
	if e := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&q); e != nil {
		fail(w, e, 400)
		return
	}
	var v critter.Result
	var e error
	switch q.Action {
	case "garden":
		v, e = store.ClaimGarden()
	case "hatch":
		v, e = store.Hatch()
	case "equip":
		v, e = store.Equip(q.ID)
	case "upgrade":
		v, e = store.Upgrade(q.ID)
	case "dispatch":
		v, e = store.Dispatch(q.ID, q.Team)
	case "claimMission":
		v, e = store.ClaimMission()
	case "expedition":
		v, e = store.Start()
	case "relic":
		v, e = store.Relic(q.ID)
	case "begin":
		st, err := store.Get()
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
		a.runs[token] = critterRun{challenge, time.Now(), store.PlayerID()}
		a.mu.Unlock()
		send(w, map[string]any{"token": token, "challenge": challenge})
		return
	case "abandon":
		rr, ok := a.takeRun(q.Token, store.PlayerID())
		if !ok {
			fail(w, errors.New("Run unavailable"), 400)
			return
		}
		if rr.Challenge.TrailStage > 0 {
			v, e = store.EndTrail(rr.Challenge)
		} else {
			send(w, map[string]bool{"ok": true})
			return
		}
	case "quitTrail":
		st, err := store.Get()
		if err != nil {
			e = err
			break
		}
		v, e = store.EndTrail(critter.Challenge{TrailStage: st.Expedition, TrailRun: st.TrailRun})

	case "finish":
		rr, ok := a.takeRun(q.Token, store.PlayerID())
		if !ok {
			fail(w, errors.New("Run expired or already claimed"), 400)
			return
		}
		v, e = store.RewardChallenge(rr.Challenge, q.Score)
	default:
		e = errors.New("Unknown action")
	}
	if e != nil {
		fail(w, e, 400)
		return
	}
	send(w, v)
}

func (a *critterHandler) takeRun(token string, player int64) (critterRun, bool) {
	a.mu.Lock()
	defer a.mu.Unlock()
	rr, ok := a.runs[token]
	if !ok || rr.Player != player {
		return critterRun{}, false
	}
	delete(a.runs, token)
	return rr, time.Since(rr.At) <= time.Hour
}
