package server

import (
	"encoding/json"
	"errors"
	"html/template"
	"log"
	"net/http"
	"os"
	"strings"

	"github.com/Monke457/led/internal/controller"
	"github.com/Monke457/led/internal/display"
	"github.com/Monke457/led/internal/updater"
	"github.com/Monke457/led/web"
)

func GetDeployedVersion() (string, error) {
	version, err := os.ReadFile("bin/deployed-version")
	if err != nil {
		return "", err
	}
	fileVersion := strings.TrimSpace(string(version))
	return fileVersion, nil
}

func Run(addr string, c *controller.Controller, snapshot func() [display.Width * display.Height]display.Pixel) error {
	templates, err := template.ParseFS(web.Assets, "templates/*.html")

	if err != nil {
		return err
	}

	mux := http.NewServeMux()

	lobby := &Lobby{}
	registerLobbyRoutes(mux, templates, lobby)

	mux.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		switch getRole(r) {
		case RoleAdmin:
			http.Redirect(w, r, "/admin", http.StatusSeeOther)

		case RolePlayer:
			http.Redirect(w, r, "/games", http.StatusSeeOther)

		default:
			unauthorized(w)
		}
	})

	mux.HandleFunc("GET /admin", func(w http.ResponseWriter, r *http.Request) {
		if !requireAdmin(w, r) {
			return
		}

		w.Header().Set("Cache-Control", "no-store")

		err := templates.ExecuteTemplate(w, "index.html", getPageData(c))
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
		}
	})

	mux.HandleFunc("GET /games", func(w http.ResponseWriter, r *http.Request) {
		if !requireAuth(w, r) {
			return
		}

		w.Header().Set("Cache-Control", "no-store")

		err := templates.ExecuteTemplate(w, "games.html", getRole(r) == RoleAdmin)

		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
		}
	})

	mux.HandleFunc("GET /games/breadtris/play", func(w http.ResponseWriter, r *http.Request) {
		if !requireAdmin(w, r) {
			return
		}

		w.Header().Set("Cache-Control", "no-store")

		err := templates.ExecuteTemplate(w, "breadtris.html", nil)

		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
		}
	})

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		w.WriteHeader(http.StatusOK)

		if _, err := w.Write([]byte("OK")); err != nil {
			log.Printf("Failed to write health response: %v", err)
		}
	})

	mux.HandleFunc("GET /update/status", func(w http.ResponseWriter, r *http.Request) {

		if !requireAdmin(w, r) {
			return
		}

		w.Header().Set("Cache-Control", "no-store")

		fileVersion, err := GetDeployedVersion()
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			log.Printf("Failed to read deployed version from file: %v", err)
			http.Error(w, "Failed to read deployed version from file", http.StatusInternalServerError)
			return
		}

		webVersion := strings.TrimSpace(r.URL.Query().Get("version"))

		if len(fileVersion) > 0 && len(webVersion) > 0 {
			if webVersion != fileVersion {
				w.Header().Set("HX-Refresh", "true")
			}
		}

		w.WriteHeader(http.StatusOK)

		status, err := os.ReadFile("bin/update-status")
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			status = []byte("Status unknown")
		}

		if _, err := w.Write(status); err != nil {
			log.Printf("Failed to write deploment status response: %v", err)
		}
	})

	mux.HandleFunc("GET /frame", func(w http.ResponseWriter, r *http.Request) {

		if !requireAdmin(w, r) {
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		frame := snapshot()

		if err := json.NewEncoder(w).Encode(frame); err != nil {
			log.Printf("Failed encode frame snapshot: %v", err)
			http.Error(w, "Failed to encode frame snapshot", http.StatusInternalServerError)
		}
	})

	mux.HandleFunc("GET /breadtris/ws", breadtrisHandler(c))

	mux.HandleFunc("POST /update", func(w http.ResponseWriter, r *http.Request) {

		if !requireAdmin(w, r) {
			return
		}

		err := updater.TriggerUpdate()

		if err != nil {
			log.Printf("Failed to trigger update: %v", err)
			http.Error(w, "Failed to trigger update", http.StatusInternalServerError)
		} else {
			w.Header().Set("Content-Type", "text/plain")
			w.WriteHeader(http.StatusAccepted)

			if _, err := w.Write([]byte("Update requested")); err != nil {
				log.Printf("Failed to write update response: %v", err)
			}
		}
	})

	mux.HandleFunc("POST /power/{state}", powerHandler(templates, c))

	mux.HandleFunc("POST /mode/", modeHandler(templates, c))

	mux.Handle("/static/", http.FileServer(http.FS(web.Assets)))

	protectedMux := http.NewCrossOriginProtection().Handler(mux)

	return http.ListenAndServe(addr, protectedMux)
}
