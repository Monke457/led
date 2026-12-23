package critter

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base32"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

const SessionLifetime = 365 * 24 * time.Hour

// Reserve player 1 for the original owner's single save. An untouched legacy
// table is never consulted again after the first successful migration.
func (s *Store) initialize() error {
	if _, err := s.db.Exec("PRAGMA busy_timeout=5000"); err != nil {
		return err
	}
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.Exec(`
 CREATE TABLE IF NOT EXISTS players (
   id INTEGER PRIMARY KEY, data TEXT NOT NULL,
   recovery BLOB UNIQUE, legacy INTEGER NOT NULL DEFAULT 0
 );
 CREATE TABLE IF NOT EXISTS sessions (
   token BLOB PRIMARY KEY, player INTEGER NOT NULL REFERENCES players(id),
   expires INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);`); err != nil {
		return err
	}
	var initialized, legacy bool
	if err = tx.QueryRow("SELECT EXISTS(SELECT 1 FROM players WHERE id=1), EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='save')").Scan(&initialized, &legacy); err != nil {
		return err
	}
	if !initialized {
		raw, _ := json.Marshal(Fresh())
		data := string(raw)
		if legacy {
			err = tx.QueryRow("SELECT data FROM save WHERE id=1").Scan(&data)
			if errors.Is(err, sql.ErrNoRows) {
				legacy = false
			} else if err != nil {
				return err
			}
		}
		if _, err = tx.Exec("INSERT INTO players(id,data,legacy) VALUES(1,?,?)", data, legacy); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (s *Store) PlayerID() int64        { return s.player }
func digest(secret string) []byte       { sum := sha256.Sum256([]byte(secret)); return sum[:] }
func (s *Store) scoped(id int64) *Store { return &Store{db: s.db, mu: s.mu, player: id} }

func (s *Store) Session(token string) (*Store, error) {
	if token == "" {
		return nil, sql.ErrNoRows
	}
	var id int64
	err := s.db.QueryRow("SELECT player FROM sessions WHERE token=? AND expires>?", digest(token), time.Now().Unix()).Scan(&id)
	if err != nil {
		return nil, err
	}
	return s.scoped(id), nil
}

// Join creates an independent browser session. Only an explicit new guest
// request can create a player. Invalid recovery keys never fall back to a guest.
func (s *Store) Join(oldToken string, recovery *string) (*Store, string, error) {
	tx, err := s.db.Begin()
	if err != nil {
		return nil, "", err
	}
	defer tx.Rollback()
	now := time.Now()
	if _, err = tx.Exec("DELETE FROM sessions WHERE expires<=?", now.Unix()); err != nil {
		return nil, "", err
	}
	var id int64
	if recovery == nil {
		raw, _ := json.Marshal(Fresh())
		res, e := tx.Exec("INSERT INTO players(data) VALUES(?)", string(raw))
		if e != nil {
			return nil, "", e
		}
		id, err = res.LastInsertId()
	} else {
		key := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(*recovery), "-", ""))
		err = tx.QueryRow("SELECT id FROM players WHERE recovery=?", digest(key)).Scan(&id)
	}
	if err != nil {
		return nil, "", err
	}
	token := rand.Text()
	if _, err = tx.Exec("INSERT INTO sessions(token,player,expires) VALUES(?,?,?)", digest(token), id, now.Add(SessionLifetime).Unix()); err != nil {
		return nil, "", err
	}
	if oldToken != "" {
		if _, err = tx.Exec("DELETE FROM sessions WHERE token=?", digest(oldToken)); err != nil {
			return nil, "", err
		}
	}
	if err = tx.Commit(); err != nil {
		return nil, "", err
	}
	return s.scoped(id), token, nil
}

func (s *Store) HasKey() (bool, error) {
	var present bool
	err := s.db.QueryRow("SELECT recovery IS NOT NULL FROM players WHERE id=?", s.player).Scan(&present)
	return present, err
}

// LegacyKey is only called by the local CLI, never an HTTP endpoint.
func (s *Store) LegacyKey() (string, error) {
	var migrated bool
	if err := s.db.QueryRow("SELECT legacy FROM players WHERE id=1").Scan(&migrated); err != nil {
		return "", err
	}
	if !migrated {
		return "", errors.New("no pre-profile save found in this database")
	}
	return s.scoped(1).RotateKey()
}

func (s *Store) RotateKey() (string, error) {
	var secret [20]byte
	if _, err := rand.Read(secret[:]); err != nil {
		return "", err
	}
	key := base32.StdEncoding.EncodeToString(secret[:])
	if _, err := s.db.Exec("UPDATE players SET recovery=? WHERE id=?", digest(key), s.player); err != nil {
		return "", err
	}
	parts := make([]string, 0, 8)
	for i := 0; i < len(key); i += 4 {
		parts = append(parts, key[i:i+4])
	}
	return strings.Join(parts, "-"), nil
}
