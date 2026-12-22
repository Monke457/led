package server

import (
	"encoding/json"
	"github.com/Monke457/led/critter-chaos/internal/game"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRoutesAndOneTimeRewards(t *testing.T) {
	s, e := game.Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	h, e := New(s)
	if e != nil {
		t.Fatal(e)
	}
	for _, path := range []string{"/", "/health", "/wallet", "/api/state", "/static/art.js", "/static/htmx.min.js", "/static/games.js"} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", path, nil))
		if w.Code != 200 {
			t.Fatalf("%s: %d", path, w.Code)
		}
	}
	post := func(body, origin string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("POST", "http://localhost/api/action", strings.NewReader(body))
		r.Header.Set("Content-Type", "application/json")
		if origin != "" {
			r.Header.Set("Origin", origin)
		}
		h.ServeHTTP(w, r)
		return w
	}
	if w := post(`{"Action":"hatch"}`, "https://elsewhere.example"); w.Code != 403 {
		t.Fatal("cross origin accepted")
	}
	for _, g := range game.Games {
		w := post(`{"Action":"begin","Game":"`+g+`"}`, "")
		if w.Code != 200 {
			t.Fatalf("begin %s: %s", g, w.Body)
		}
		var v map[string]string
		json.Unmarshal(w.Body.Bytes(), &v)
		body := `{"Action":"finish","Token":"` + v["token"] + `","Score":12}`
		w = post(body, "")
		if w.Code != http.StatusOK {
			t.Fatalf("finish %s: %s", g, w.Body)
		}
		if w = post(body, ""); w.Code != 400 {
			t.Fatal("duplicate reward accepted")
		}
	}
	st, _ := s.Get()
	if st.Runs != 5 {
		t.Fatalf("runs %d", st.Runs)
	}
}
