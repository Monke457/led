package server

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"strconv"
	"time"

	"github.com/Monke457/led/internal/critter"
)

// Only accept Caddy's scheme when the direct peer is the local proxy.
func profileCookie(r *http.Request) *http.Cookie {
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	secure := r.TLS != nil || (net.ParseIP(host).IsLoopback() && r.Header.Get("X-Forwarded-Proto") == "https")
	name := "critter_session"
	if secure {
		name = "__Host-critter_session"
	}
	return &http.Cookie{Name: name, Path: "/", HttpOnly: true, Secure: secure, SameSite: http.SameSiteLaxMode, MaxAge: int(critter.SessionLifetime / time.Second)}
}
func sessionToken(r *http.Request) string {
	c, err := r.Cookie(profileCookie(r).Name)
	if err != nil {
		return ""
	}
	return c.Value
}
func join(w http.ResponseWriter, r *http.Request, db *critter.Store, key *string) (*critter.Store, error) {
	p, token, err := db.Join(sessionToken(r), key)
	if err == nil {
		c := profileCookie(r)
		c.Value = token
		http.SetCookie(w, c)
	}
	return p, err
}

type playerHandler func(http.ResponseWriter, *http.Request, *critter.Store)

func withPlayer(db *critter.Store, h playerHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		p, err := db.Session(sessionToken(r))
		switch {
		case errors.Is(err, sql.ErrNoRows):
			fail(w, errors.New("Session expired. Reload and restore your save with its key."), 401)
			return
		case err != nil:
			fail(w, errors.New("Save unavailable"), 500)
			return
		}
		if r.Method == "POST" {
			if r.Header.Get("Content-Type") != "application/json" {
				fail(w, errors.New("JSON required"), 415)
				return
			}
			// A profile restored in another tab changes the browser's cookie.
			// Never apply stale game actions to the newly selected save.
			if r.Header.Get("X-Critter-Player") != strconv.FormatInt(p.PlayerID(), 10) {
				fail(w, errors.New("Profile changed. Reload to continue."), 409)
				return
			}
		}
		h(w, r, p)
	}
}

func profileAction(w http.ResponseWriter, r *http.Request, p *critter.Store) {
	var input struct{ Action, Key string }
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input) != nil {
		fail(w, errors.New("Invalid request"), 400)
		return
	}
	switch input.Action {
	case "generate":
		key, err := p.RotateKey()
		if err != nil {
			fail(w, errors.New("Could not create a key"), 500)
			return
		}
		send(w, map[string]string{"key": key})
	case "restore", "guest":
		var key *string
		if input.Action == "restore" {
			key = &input.Key
		}
		next, err := join(w, r, p, key)
		if errors.Is(err, sql.ErrNoRows) {
			fail(w, errors.New("Key not recognised. Your current save is unchanged."), 400)
			return
		}
		if err != nil {
			fail(w, errors.New("Could not switch profiles"), 500)
			return
		}
		send(w, map[string]int64{"player": next.PlayerID()})
	default:
		fail(w, errors.New("Unknown profile action"), 400)
	}
}
