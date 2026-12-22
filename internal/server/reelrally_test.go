package server

import (
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRallyRoutes(t *testing.T) {
	setupAuth(t)
	app, err := newWebApp()
	if err != nil {
		t.Fatal(err)
	}
	mux := app.rallyMux()
	for _, tc := range []struct {
		method, path, body string
		login              bool
		want               int
	}{
		{"GET", "/", "", false, 401},
		{"GET", "/pads", "", false, 401},
		{"POST", "/pads", "1,2,3", false, 401},
		{"GET", "/", "", true, 200},
		{"GET", "/health", "", false, 200},
		{"GET", "/static/reelrally/main.js", "", false, 200},
		{"POST", "/pads", "bad", true, 400},
		{"POST", "/pads", "1,2,3", true, 204},
	} {
		r := httptest.NewRequest(tc.method, tc.path, strings.NewReader(tc.body))
		r.Header.Set("X-Rally", "1")
		if tc.login {
			r.SetBasicAuth("player", "test-player-password")
		}
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, r)
		if w.Code != tc.want {
			t.Errorf("%s %s got %d, want %d", tc.method, tc.path, w.Code, tc.want)
		}
	}
}
