package server

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	_ "github.com/mattn/go-sqlite3"
)

type DungConfig struct{ Addr, DBPath string }

func openFarm(path string) (*sql.DB, error) {
	db, err := sql.Open("sqlite3", path)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS farms (
 session BLOB PRIMARY KEY, revision TEXT NOT NULL, state BLOB NOT NULL)`)
	if err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}

type farmSave struct {
	Revision string          `json:"revision"`
	State    json.RawMessage `json:"state"`
}

// Use the same trusted proxy rules as Critter, with an independent cookie.
func farmCookie(r *http.Request) *http.Cookie {
	c := profileCookie(r)
	c.Name = "dungho_session"
	if c.Secure {
		c.Name = "__Host-dungho_session"
	}
	c.MaxAge = int((365 * 24 * time.Hour) / time.Second)
	if old, err := r.Cookie(c.Name); err == nil {
		c.Value = old.Value
	}
	return c
}

func (app *webApp) dungMux(db *sql.DB) http.Handler {
	m := app.newMux()
	m.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		if err := app.templates.ExecuteTemplate(w, "dungho.html", nil); err != nil {
			http.Error(w, "template error", 500)
		}
	})
	m.HandleFunc("GET /farm", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		c := farmCookie(r)
		key := sha256.Sum256([]byte(c.Value))
		var s farmSave
		err := db.QueryRowContext(r.Context(), "SELECT revision,state FROM farms WHERE session=?", key[:]).Scan(&s.Revision, &s.State)
		if errors.Is(err, sql.ErrNoRows) {
			c.Value = rand.Text()
			key = sha256.Sum256([]byte(c.Value))
			s.Revision = rand.Text()
			s.State = json.RawMessage("null")
			_, err = db.ExecContext(r.Context(), "INSERT INTO farms VALUES (?,?,?)", key[:], s.Revision, []byte(s.State))
		}
		if err != nil {
			http.Error(w, "Save unavailable", 500)
			return
		}
		http.SetCookie(w, c)
		send(w, s)
	})
	// The browser runs the simulation. An opaque revision prevents a stale tab
	// (including one whose session cookie has changed) overwriting another run.
	m.HandleFunc("POST /farm", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		c := farmCookie(r)
		if c.Value == "" || r.Header.Get("Content-Type") != "application/json" {
			http.Error(w, "Session and JSON required", 403)
			return
		}
		var s farmSave
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 65536)).Decode(&s) != nil || len(s.State) == 0 || s.State[0] != '{' {
			http.Error(w, "Invalid save", 400)
			return
		}
		key := sha256.Sum256([]byte(c.Value))
		next := rand.Text()
		result, err := db.ExecContext(r.Context(), "UPDATE farms SET revision=?,state=? WHERE session=? AND revision=?", next, []byte(s.State), key[:], s.Revision)
		if err != nil {
			http.Error(w, "Save failed", 500)
			return
		}
		if n, _ := result.RowsAffected(); n != 1 {
			http.Error(w, "Farm changed. Reload to continue.", 409)
			return
		}
		send(w, map[string]string{"revision": next})
	})
	return app.protect(m)
}
