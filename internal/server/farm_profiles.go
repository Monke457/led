package server

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/Monke457/led/internal/recovery"
)

// Older farms were identified directly by the hash of their only cookie.
// Move each hash to its own session and preserve both the save and its revision.
func initFarms(db *sql.DB) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var legacy bool
	if err = tx.QueryRow("SELECT EXISTS(SELECT 1 FROM pragma_table_info('farms') WHERE name='session')").Scan(&legacy); err != nil {
		return err
	}
	if legacy {
		if _, err = tx.Exec("ALTER TABLE farms RENAME TO legacy_farms"); err != nil {
			return err
		}
	}
	if _, err = tx.Exec(`
 CREATE TABLE IF NOT EXISTS farms (
    id INTEGER PRIMARY KEY, revision TEXT NOT NULL, state BLOB NOT NULL, recovery BLOB UNIQUE
 );
 CREATE TABLE IF NOT EXISTS farm_sessions (
    token BLOB PRIMARY KEY, farm INTEGER NOT NULL REFERENCES farms(id), expires INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS farm_expiry ON farm_sessions(expires);`); err != nil {
		return err
	}
	if legacy {
		if _, err = tx.Exec(`INSERT INTO farms(id,revision,state) SELECT rowid,revision,state FROM legacy_farms`); err != nil {
			return err
		}
		if _, err = tx.Exec(`INSERT INTO farm_sessions(token,farm,expires) SELECT session,rowid,? FROM legacy_farms`, time.Now().Add(farmLifetime).Unix()); err != nil {
			return err
		}
		if _, err = tx.Exec("DROP TABLE legacy_farms"); err != nil {
			return err
		}
	}
	return tx.Commit()
}

const farmLifetime = 365 * 24 * time.Hour

func farmToken(value string) []byte {
	sum := sha256.Sum256([]byte(value))
	return sum[:]
}

func newFarm(tx *sql.Tx) (int64, error) {
	result, err := tx.Exec("INSERT INTO farms(revision,state) VALUES(?,?)", rand.Text(), []byte("null"))
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

func linkFarm(tx *sql.Tx, id int64, c *http.Cookie) error {
	c.Value = rand.Text()
	now := time.Now()
	if _, err := tx.Exec("DELETE FROM farm_sessions WHERE expires<=?", now.Unix()); err != nil {
		return err
	}
	_, err := tx.Exec("INSERT INTO farm_sessions(token,farm,expires) VALUES(?,?,?)", farmToken(c.Value), id, now.Add(farmLifetime).Unix())
	return err
}

func loadFarm(ctx context.Context, db *sql.DB, c *http.Cookie) (farmSave, error) {
	var s farmSave
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return s, err
	}
	defer tx.Rollback()
	now := time.Now()
	err = tx.QueryRow(`UPDATE farm_sessions SET expires=? WHERE token=? AND expires>? RETURNING farm`,
		now.Add(farmLifetime).Unix(), farmToken(c.Value), now.Unix()).Scan(&s.Player)
	if errors.Is(err, sql.ErrNoRows) {
		s.Player, err = newFarm(tx)
		if err == nil {
			err = linkFarm(tx, s.Player, c)
		}
	}
	if err != nil {
		return s, err
	}
	err = tx.QueryRow("SELECT revision,state,recovery IS NOT NULL FROM farms WHERE id=?", s.Player).Scan(&s.Revision, &s.State, &s.HasKey)
	if err != nil {
		return s, err
	}
	return s, tx.Commit()
}

// Check the source save before switching. A failed restore leaves the original
// session usable. Only the requesting browser changes sessions on success.
func farmProfile(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		c := farmCookie(r)
		if c.Value == "" || r.Header.Get("Content-Type") != "application/json" {
			fail(w, errors.New("Session and JSON required"), 403)
			return
		}
		var input struct{ Action, Key, Revision string }
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input) != nil {
			fail(w, errors.New("Invalid request"), 400)
			return
		}
		unavailable := func() { fail(w, errors.New("Could not update your profile. Try again."), 500) }
		tx, err := db.BeginTx(r.Context(), nil)
		if err != nil {
			unavailable()
			return
		}
		defer tx.Rollback()
		current := farmToken(c.Value)
		var id int64
		var hasKey bool
		err = tx.QueryRow(`SELECT f.id, f.recovery IS NOT NULL FROM farms f JOIN farm_sessions s ON s.farm=f.id
    WHERE s.token=? AND s.expires>? AND f.revision=?`, current, time.Now().Unix(), input.Revision).Scan(&id, &hasKey)
		if errors.Is(err, sql.ErrNoRows) {
			fail(w, errors.New("Farm changed. Reload before switching or creating a key."), 409)
			return
		}
		if err != nil {
			unavailable()
			return
		}
		switch input.Action {
		case "generate", "replace":
			if hasKey != (input.Action == "replace") {
				fail(w, errors.New("Key status changed on another device. Reload the farm first."), 409)
				return
			}
			key := recovery.New()
			if _, err = tx.Exec("UPDATE farms SET recovery=? WHERE id=?", recovery.Digest(key), id); err != nil || tx.Commit() != nil {
				unavailable()
				return
			}
			send(w, map[string]string{"key": key})
			return
		case "restore":
			err = tx.QueryRow("SELECT id FROM farms WHERE recovery=?", recovery.Digest(input.Key)).Scan(&id)
			if errors.Is(err, sql.ErrNoRows) {
				fail(w, errors.New("Key not recognised. Your current farm is unchanged."), 400)
				return
			}
		case "guest":
			id, err = newFarm(tx)
		default:
			fail(w, errors.New("Unknown profile action"), 400)
			return
		}
		if err != nil {
			unavailable()
			return
		}
		if _, err = tx.Exec("DELETE FROM farm_sessions WHERE token=?", current); err != nil {
			unavailable()
			return
		}
		if err = linkFarm(tx, id, c); err != nil || tx.Commit() != nil {
			unavailable()
			return
		}
		http.SetCookie(w, c)
		send(w, map[string]int64{"player": id})
	}
}
