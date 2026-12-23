package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/Monke457/led/internal/critter"
)

func TestProfileBoundRuns(t *testing.T) {
	db, err := critter.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	app, err := newWebApp()
	if err != nil {
		t.Fatal(err)
	}
	h := app.critterMux(db)
	start := func() (*http.Cookie, string) {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("GET", "https://critter.local/", nil)
		h.ServeHTTP(w, r)
		c := w.Result().Cookies()[0]
		if !c.Secure || !c.HttpOnly || c.SameSite != http.SameSiteLaxMode || c.MaxAge <= 0 || c.Name != "__Host-critter_session" {
			t.Fatal("missing cookie protections")
		}
		p, err := db.Session(c.Value)
		if err != nil {
			t.Fatal(err)
		}
		return c, strconv.FormatInt(p.PlayerID(), 10)
	}
	a, aid := start()
	b, bid := start()
	post := func(cookie *http.Cookie, player, body string, want int) string {
		t.Helper()
		r := httptest.NewRequest("POST", "https://critter.local/api/action", strings.NewReader(body))
		r.Header.Set("X-Critter-Player", player)
		r.Header.Set("Content-Type", "application/json")
		r.AddCookie(cookie)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != want {
			t.Fatalf("got %d want %d: %s", w.Code, want, w.Body)
		}
		return w.Body.String()
	}
	post(b, aid, `{"Action":"hatch"}`, 409)
	var run struct{ Token string }
	if err = json.Unmarshal([]byte(post(a, aid, `{"Action":"begin","Game":"Sky"}`, 200)), &run); err != nil || run.Token == "" {
		t.Fatal("no run")
	}
	finish := `{"Action":"finish","Score":12,"Token":"` + run.Token + `"}`
	post(b, bid, finish, 400)
	post(b, bid, `{"Action":"abandon","Token":"`+run.Token+`"}`, 400)
	post(a, aid, finish, 200)
	post(a, aid, finish, 400)
}
