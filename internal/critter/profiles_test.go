package critter

import (
	"database/sql"
	"errors"
	"path/filepath"
	"strings"
	"testing"
)

func TestOriginalSaveIsReservedAndMigratesOnce(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	db, err := sql.Open("sqlite3", path)
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`CREATE TABLE save(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL);
 INSERT INTO save VALUES(1,'{"Bits":837,"Dust":21,"Runs":9,"Owned":{"miso":{"Level":3,"Copies":2}},"Equipped":"miso","Best":{"Sky":20},"Relics":[]}')`)
	db.Close()
	if err != nil {
		t.Fatal(err)
	}
	s, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	guest, token, err := s.Join("", nil)
	if err != nil {
		t.Fatal(err)
	}
	if st, e := guest.Get(); e != nil || st.Bits != Fresh().Bits || guest.PlayerID() == 1 {
		t.Fatal("first visitor inherited save")
	}
	key, err := s.LegacyKey()
	if err != nil {
		t.Fatal(err)
	}
	p, session, err := s.Join(token, &key)
	if err != nil {
		t.Fatal(err)
	}
	if _, e := s.Session(token); !errors.Is(e, sql.ErrNoRows) {
		t.Fatal("old session not invalidated")
	}
	if st, e := p.Get(); e != nil || st.Bits != 837 || st.Runs != 9 || st.Owned["miso"].Level != 3 {
		t.Fatal(st, e)
	}
	if _, err = p.Hatch(); err != nil {
		t.Fatal(err)
	}
	s.Close()
	s, err = Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	restored, err := s.Session(session)
	if err != nil {
		t.Fatal(err)
	}
	if st, e := restored.Get(); e != nil || st.Bits != 837-EggCost {
		t.Fatal("migration replayed", st, e)
	}
}

func TestRecoveryRotationAndExpiry(t *testing.T) {
	s, err := Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if _, err = s.LegacyKey(); err == nil {
		t.Fatal("fresh database reported a legacy save")
	}
	a, ta, err := s.Join("", nil)
	if err != nil {
		t.Fatal(err)
	}
	key, err := a.RotateKey()
	if err != nil {
		t.Fatal(err)
	}
	normalized := strings.ToLower(strings.ReplaceAll(key, "-", ""))
	b, tb, err := s.Join("", &normalized)
	if err != nil || b.PlayerID() != a.PlayerID() {
		t.Fatal("failed to link")
	}
	if _, err = b.RotateKey(); err != nil {
		t.Fatal(err)
	}
	if _, _, err = s.Join(ta, &key); !errors.Is(err, sql.ErrNoRows) {
		t.Fatal("replaced key accepted")
	}
	if _, err = s.Session(ta); err != nil {
		t.Fatal("invalid restore detached player")
	}
	if _, err = s.db.Exec("UPDATE sessions SET expires=0 WHERE token=?", digest(tb)); err != nil {
		t.Fatal(err)
	}
	if _, err = s.Session(tb); !errors.Is(err, sql.ErrNoRows) {
		t.Fatal("expired session accepted")
	}
}
