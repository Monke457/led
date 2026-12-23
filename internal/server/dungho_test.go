package server

import (
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
)

func TestFarmProfiles(t *testing.T) {
	app, err := newWebApp()
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(t.TempDir(), "farm.db")
	open := func() http.Handler {
		db, err := openFarm(path)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { db.Close() })
		return app.dungMux(db)
	}
	mux := open()
	request := func(method, path, body string, c *http.Cookie, want int) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		if c != nil {
			req.AddCookie(c)
		}
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, req)
		if w.Code != want {
			t.Fatalf("%s %s got %d, want %d: %s", method, path, w.Code, want, w.Body.String())
		}
		return w
	}
	request("GET", "/", "", nil, 200)
	request("GET", "/static/dungho/game.js", "", nil, 200)
	request("GET", "/admin", "", nil, 404)
	request("GET", "/api/state", "", nil, 404)
	load := func(c *http.Cookie) (farmSave, *http.Cookie) {
		w := request("GET", "/farm", "", c, 200)
		var s farmSave
		if err := json.Unmarshal(w.Body.Bytes(), &s); err != nil {
			t.Fatal(err)
		}
		return s, w.Result().Cookies()[0]
	}
	first, c1 := load(nil)
	_, c2 := load(nil)
	if !c1.HttpOnly || c1.Name == "critter_session" || c1.Value == c2.Value {
		t.Fatal("invalid farm cookies")
	}
	body := fmt.Sprintf(`{"revision":%q,"state":{"day":7}}`, first.Revision)
	request("POST", "/farm", body, nil, 403)
	request("POST", "/farm", body, c2, 409)
	request("POST", "/farm", body, c1, 200)
	request("POST", "/farm", body, c1, 409)
	request("POST", "/farm", `{"state":[]}`, c1, 400)
	request("POST", "/farm", `{"state":{"x":"`+strings.Repeat("a", 66000)+`"}}`, c1, 400)
	mux = open()
	saved, _ := load(c1)
	other, _ := load(c2)
	if string(saved.State) != `{"day":7}` || saved.Revision == first.Revision || string(other.State) != "null" {
		t.Fatal("save was lost or leaked")
	}

	profile := func(c *http.Cookie, rev, action, key string, status int) *httptest.ResponseRecorder {
		t.Helper()
		payload := fmt.Sprintf(`{"revision":%q,"action":%q,"key":%q}`, rev, action, key)
		res := request("POST", "/farm/profile", payload, c, status)
		if res.Header().Get("Cache-Control") != "no-store" {
			t.Fatal("profile response may be cached")
		}
		if status != 200 && len(res.Result().Cookies()) != 0 {
			t.Fatal("rejected switch changed browser session")
		}
		return res
	}
	generate := func(c *http.Cookie, rev, action string) string {
		t.Helper()
		w := profile(c, rev, action, "", 200)
		var v struct{ Key string }
		if json.Unmarshal(w.Body.Bytes(), &v) != nil || len(v.Key) != 39 {
			t.Fatal("expected a grouped key")
		}
		return v.Key
	}
	profile(nil, saved.Revision, "generate", "", 403)
	profile(c1, first.Revision, "generate", "", 409)
	profile(c2, saved.Revision, "generate", "", 409)
	key := generate(c1, saved.Revision, "generate")
	profile(c1, saved.Revision, "generate", "", 409)
	profile(c2, other.Revision, "restore", "invalid", 400)
	if check, _ := load(c2); check.Player != other.Player {
		t.Fatal("invalid key changed farm")
	}
	normalized := strings.ToLower(strings.ReplaceAll(key, "-", ""))
	linked := profile(c2, other.Revision, "restore", normalized, 200).Result().Cookies()[0]
	if linked.Value == c1.Value || linked.Value == c2.Value || !linked.HttpOnly {
		t.Fatal("device needs its own fresh session")
	}
	mux = open()
	second, _ := load(linked)
	if !second.HasKey || second.Player != saved.Player || second.Revision != saved.Revision || string(second.State) != string(saved.State) {
		t.Fatal("second device lost the shared save after reopening")
	}
	profile(c2, other.Revision, "guest", "", 409)
	next := generate(linked, second.Revision, "replace")
	if next == key {
		t.Fatal("key was not rotated")
	}
	guest := profile(linked, second.Revision, "guest", "", 200).Result().Cookies()[0]
	empty, _ := load(guest)
	if empty.Player == saved.Player || empty.HasKey || string(empty.State) != "null" {
		t.Fatal("guest inherited farm")
	}
	profile(guest, empty.Revision, "restore", key, 400)
	restored := profile(guest, empty.Revision, "restore", next, 200).Result().Cookies()[0]
	update := fmt.Sprintf(`{"revision":%q,"state":{"day":8}}`, saved.Revision)
	request("POST", "/farm", update, linked, 409)
	request("POST", "/farm", update, c1, 200)
	request("POST", "/farm", update, restored, 409)
	profile(restored, saved.Revision, "replace", "", 409)
	if check, _ := load(restored); string(check.State) != `{"day":8}` || check.Player != saved.Player {
		t.Fatal("progress did not reach linked session")
	}
}

func TestLegacyFarmSessions(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	old, err := sql.Open("sqlite3", path)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = old.Exec("CREATE TABLE farms (session BLOB PRIMARY KEY, revision TEXT NOT NULL, state BLOB NOT NULL)"); err != nil {
		t.Fatal(err)
	}
	for i := 1; i <= 2; i++ {
		digest := sha256.Sum256([]byte(fmt.Sprintf("device-%d", i)))
		if _, err = old.Exec("INSERT INTO farms VALUES (?,?,?)", digest[:], fmt.Sprintf("rev-%d", i), []byte(fmt.Sprintf(`{"day":%d}`, i))); err != nil {
			t.Fatal(err)
		}
	}
	old.Close()
	db, err := openFarm(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	for i := 1; i <= 2; i++ {
		token := fmt.Sprintf("device-%d", i)
		c := &http.Cookie{Value: token}
		s, err := loadFarm(t.Context(), db, c)
		if err != nil || c.Value != token || s.Revision != fmt.Sprintf("rev-%d", i) || s.HasKey || string(s.State) != fmt.Sprintf(`{"day":%d}`, i) {
			t.Fatal("migration did not preserve existing farm", err)
		}
	}
	if _, err = db.Exec("UPDATE farm_sessions SET expires=0 WHERE token=?", farmToken("device-1")); err != nil {
		t.Fatal(err)
	}
	expired := &http.Cookie{Value: "device-1"}
	s, err := loadFarm(t.Context(), db, expired)
	if err != nil || expired.Value == "device-1" || string(s.State) != "null" {
		t.Fatal("expired session retained access", err)
	}
	if err = db.Close(); err != nil {
		t.Fatal(err)
	}
	db, err = openFarm(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	lost, err := loadFarm(t.Context(), db, &http.Cookie{Value: "device-1"})
	if err != nil || string(lost.State) != "null" {
		t.Fatal("migration replayed", err)
	}
	var count int
	if err = db.QueryRow("SELECT COUNT(*) FROM farms WHERE revision IN ('rev-1','rev-2')").Scan(&count); err != nil || count != 2 {
		t.Fatal("expiry removed an existing save", err)
	}
}
