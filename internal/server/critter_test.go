package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/Monke457/led/internal/controller"
	"github.com/Monke457/led/internal/critter"
	"github.com/Monke457/led/internal/display"
)

func setupAuth(t *testing.T) {
	t.Helper()
	t.Setenv("BREADWALL_USERNAME", "test-admin")
	t.Setenv("BREADWALL_PASSWORD", "test-admin-password")
	t.Setenv("BREADWALL_PLAYER_PASSWORD", "test-player-password")
}

func TestSharedWebAndAuth(t *testing.T) {
	setupAuth(t)
	st, e := critter.Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer st.Close()
	app, e := newWebApp()
	if e != nil {
		t.Fatal(e)
	}
	virtual := &display.VirtualDisplay{}
	bread := app.breadwallMux(controller.New(virtual), virtual.Snapshot)
	game := app.critterMux(st)
	get := func(h http.Handler, path, user, pass string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("GET", path, nil)
		if user != "" {
			r.SetBasicAuth(user, pass)
		}
		h.ServeHTTP(w, r)
		return w
	}
	for _, h := range []http.Handler{bread, game} {
		for _, path := range []string{"/health", "/static/htmx.min.js"} {
			if w := get(h, path, "", ""); w.Code != 200 {
				t.Fatalf("shared route %s: %d", path, w.Code)
			}
		}
		for _, creds := range [][2]string{{"", ""}, {"player", "wrong"}, {"test-admin", "wrong"}} {
			if w := get(h, "/", creds[0], creds[1]); w.Code != 401 || !strings.Contains(w.Header().Get("WWW-Authenticate"), "Breadwall") {
				t.Fatalf("auth challenge: %d %s", w.Code, w.Header())
			}
		}
	}
	for _, creds := range [][2]string{{"test-admin", "test-admin-password"}, {"player", "test-player-password"}} {
		for _, path := range []string{"/", "/arcade", "/hatchery", "/critterdex", "/expeditions", "/static/critter/favicon.svg", "/wallet", "/api/state", "/static/critter/art.js", "/static/critter/games.js", "/static/critter/style.css"} {
			if w := get(game, path, creds[0], creds[1]); w.Code != 200 {
				t.Fatalf("game %s: %d", path, w.Code)
			}
		}
	}
	for _, path := range []string{"/wallet", "/api/state"} {
		if w := get(game, path, "", ""); w.Code != 401 {
			t.Fatalf("unauthenticated game %s: %d", path, w.Code)
		}
	}
	if w := get(game, "/admin", "test-admin", "test-admin-password"); w.Code != 404 {
		t.Fatalf("LED admin exposed on game port: %d", w.Code)
	}
	if w := get(bread, "/admin", "player", "test-player-password"); w.Code != 403 {
		t.Fatalf("player admin: %d", w.Code)
	}
	if w := get(bread, "/admin", "test-admin", "test-admin-password"); w.Code != 200 || !strings.Contains(w.Body.String(), "Breadwall") {
		t.Fatalf("admin: %d", w.Code)
	}
	if w := get(bread, "/games", "player", "test-player-password"); w.Code != 200 {
		t.Fatalf("bread games: %d", w.Code)
	}
	if w := get(bread, "/api/state", "test-admin", "test-admin-password"); w.Code != 404 {
		t.Fatalf("game API exposed on LED port: %d", w.Code)
	}
}
func TestCritterOneTimeRewards(t *testing.T) {
	setupAuth(t)
	s, e := critter.Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	app, e := newWebApp()
	if e != nil {
		t.Fatal(e)
	}
	h := app.critterMux(s)
	post := func(body, origin string, auth bool) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("POST", "http://localhost/api/action", strings.NewReader(body))
		r.Header.Set("Content-Type", "application/json")
		if auth {
			r.SetBasicAuth("player", "test-player-password")
		}
		if origin != "" {
			r.Header.Set("Origin", origin)
		}
		h.ServeHTTP(w, r)
		return w
	}
	if w := post(`{"Action":"hatch"}`, "", false); w.Code != 401 {
		t.Fatal("unauthenticated mutation accepted")
	}
	if w := post(`{"Action":"hatch"}`, "https://elsewhere.example", true); w.Code != 403 {
		t.Fatalf("cross origin status %d", w.Code)
	}
	for _, g := range critter.Games {
		w := post(`{"Action":"begin","Game":"`+g+`"}`, "", true)
		if w.Code != 200 {
			t.Fatalf("begin %s: %s", g, w.Body)
		}
		var v struct {
			Token     string
			Challenge critter.Challenge
		}
		if err := json.Unmarshal(w.Body.Bytes(), &v); err != nil {
			t.Fatal(err)
		}
		body := `{"Action":"finish","Token":"` + v.Token + `","Score":12}`
		if w = post(body, "", true); w.Code != 200 {
			t.Fatalf("finish %s: %s", g, w.Body)
		}
		if w = post(body, "", true); w.Code != 400 {
			t.Fatal("duplicate reward accepted")
		}
	}
	st, _ := s.Get()
	if st.Runs != 5 {
		t.Fatalf("runs %d", st.Runs)
	}
}
func TestDefaultCritterDB(t *testing.T) {
	t.Chdir(t.TempDir())
	if db := DefaultCritterDB(); db != "critter.db" {
		t.Fatal(db)
	}
	if e := os.Mkdir("critter-chaos", 0700); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile("critter-chaos/critter.db", nil, 0600); e != nil {
		t.Fatal(e)
	}
	if db := DefaultCritterDB(); db != "critter-chaos/critter.db" {
		t.Fatal(db)
	}
	if e := os.WriteFile("critter.db", nil, 0600); e != nil {
		t.Fatal(e)
	}
	if db := DefaultCritterDB(); db != "critter.db" {
		t.Fatal(db)
	}
}
