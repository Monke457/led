package server

import (
	"html/template"
	"log"
	"net/http"
	"strings"
	"unicode/utf8"
)

const playerCookie = "breadwall_player"

func getPlayerID(r *http.Request) string {
	cookie, err := r.Cookie(playerCookie)

	if err != nil {
		return ""
	}

	return cookie.Value
}

func setPlayerCookie(w http.ResponseWriter, r *http.Request, id string) {
	maxAge := 0

	if id == "" {
		maxAge = -1
	}

	http.SetCookie(w, &http.Cookie{
		Name:     playerCookie,
		Value:    id,
		Path:     "/",
		HttpOnly: true,
		Secure:   r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https",
		SameSite: http.SameSiteLaxMode,
		MaxAge:   maxAge,
	})
}

func registerLobbyRoutes(mux *http.ServeMux, templates *template.Template, lobby *Lobby) {

	mux.HandleFunc("GET /games/breadtris", func(w http.ResponseWriter, r *http.Request) {
		if !requireAuth(w, r) {
			return
		}

		w.Header().Set("Cache-Control", "no-store")

		id := getPlayerID(r)
		data := lobby.Snapshot(id)

		if id != "" && !data.Joined {
			setPlayerCookie(w, r, "")
		}

		if err := templates.ExecuteTemplate(w, "lobby.html", data); err != nil {
			log.Printf("Failed to render lobby: %v", err)
		}
	})

	mux.HandleFunc("GET /games/breadtris/roster", func(w http.ResponseWriter, r *http.Request) {
		if !requireAuth(w, r) {
			return
		}

		w.Header().Set("Cache-Control", "no-store")

		id := getPlayerID(r)
		data := lobby.Snapshot(id)

		// The player's session has expired
		if id != "" && !data.Joined {
			setPlayerCookie(w, r, "")

			w.Header().Set("HX-Redirect", "/games/breadtris")

			return
		}

		// The match state has changed
		wasStarted := r.URL.Query().Get("started") == "true"

		if wasStarted != data.Started {
			w.Header().Set("HX-Redirect", "/games/breadtris")
			return
		}

		if err := templates.ExecuteTemplate(w, "lobby-roster", data); err != nil {
			log.Printf("Failed to render roster: %v", err)
		}
	})

	mux.HandleFunc("POST /games/breadtris", func(w http.ResponseWriter, r *http.Request) {
		if !requireAuth(w, r) {
			return
		}

		id := getPlayerID(r)

		r.Body = http.MaxBytesReader(w, r.Body, 4096)

		if err := r.ParseForm(); err != nil {
			http.Error(w, "Invalid form", http.StatusBadRequest)
			return
		}

		switch r.PostForm.Get("action") {
		case "join":
			name := strings.TrimSpace(r.PostForm.Get("name"))

			if name == "" || utf8.RuneCountInString(name) > 24 {
				http.Error(w, "Invalid player name", http.StatusBadRequest)
				return
			}

			newID, ok := lobby.Join(id, name)

			if !ok {
				http.Error(w, "Lobby is full or match has already started", http.StatusConflict)
				return
			}

			setPlayerCookie(w, r, newID)

		case "leave":
			lobby.Leave(id)
			setPlayerCookie(w, r, "")

		case "ready", "unready":
			ready := r.PostForm.Get("action") == "ready"

			if !lobby.SetReady(id, ready) {
				http.Error(w, "Player not in lobby or match already started", http.StatusConflict)
				return
			}

		default:
			http.Error(w, "Invalid lobby action", http.StatusBadRequest)
			return
		}

		http.Redirect(w, r, "/games/breadtris", http.StatusSeeOther)
	})
}
