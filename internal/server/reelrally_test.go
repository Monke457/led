package server

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRallyRoutes(t *testing.T) {
	app, err := newWebApp()
	if err != nil {
		t.Fatal(err)
	}
	mux := app.rallyMux()
	for _, tc := range []struct {
		method, path, body string
		want               int
	}{
		{"GET", "/", "", 200},
		{"GET", "/admin", "", 404},
		{"GET", "/health", "", 200},
		{"GET", "/static/reelrally/main.js", "", 200},
		{"POST", "/pads", "bad", 400},
		{"POST", "/pads", "1,2,3", 204},
	} {
		r := httptest.NewRequest(tc.method, tc.path, strings.NewReader(tc.body))
		r.Header.Set("X-Rally", "1")
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, r)
		if w.Code != tc.want {
			t.Errorf("%s %s got %d, want %d", tc.method, tc.path, w.Code, tc.want)
		}
	}
	// Cancel before dispatch so the event stream flushes once and returns.
	r := httptest.NewRequest("GET", "/pads", nil)
	ctx, cancel := context.WithCancel(r.Context())
	cancel()
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, r.WithContext(ctx))
	if w.Code != 200 || !w.Flushed || !strings.Contains(w.Body.String(), ": connected") {
		t.Fatalf("anonymous stream: %d %q", w.Code, w.Body)
	}
	for _, origin := range []string{"", "https://elsewhere.example"} {
		r := httptest.NewRequest("POST", "/pads", strings.NewReader("1,2,3"))
		if origin != "" {
			r.Header.Set("Origin", origin)
			r.Header.Set("X-Rally", "1")
		}
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, r)
		if w.Code != 403 {
			t.Errorf("unguarded relay input from %q: %d", origin, w.Code)
		}
	}
}
