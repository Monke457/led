package server

import (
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
}
