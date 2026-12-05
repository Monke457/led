package server

import (
	"errors"
	"html/template"
	"log"
	"net/http"
	"os"

	"github.com/Monke457/led/internal/controller"
)

type PageData struct {
	Powered bool
	Mode string
	AppVersion string
	Modes []string
}

func getPageData(c *controller.Controller) PageData {
	fileVersion, err := GetDeployedVersion()

	if err != nil || len(fileVersion) == 0{
		fileVersion = "Unknown"

		if err != nil && !errors.Is(err, os.ErrNotExist) {
			log.Printf("Failed to read deployed version from file: %v", err)
		}
	}

	return PageData{
		Powered: c.IsPowered(),
		Mode: c.GetMode(),
		AppVersion: fileVersion,
		Modes: []string{"life", "rainbow", "test", "talsee", "talsee-icon", "breadtris"},
	}
}

func powerHandler(templates *template.Template, c *controller.Controller) http.HandlerFunc {

    return func(w http.ResponseWriter, r *http.Request) {

		if !isAuthenticated(r) {
			w.Header().Set("WWW-Authenticate", `Basic realm="Breadwall"`)
            http.Error(w, "Unauthorized to request update", http.StatusUnauthorized)
			return
		}

        state := r.PathValue("state")

        if state != "on" && state != "off" {
            http.Error(w, "Invalid power state", http.StatusBadRequest)
            return
        }

        if err := c.SetPower(state == "on"); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }

        if err := templates.ExecuteTemplate(w, "power", getPageData(c)); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
        }
    }
}

func modeHandler(templates *template.Template, c *controller.Controller) http.HandlerFunc {

    return func(w http.ResponseWriter, r *http.Request) {

		if !isAuthenticated(r) {
			w.Header().Set("WWW-Authenticate", `Basic realm="Breadwall"`)
            http.Error(w, "Unauthorized to request update", http.StatusUnauthorized)
			return
		}

        mode := r.FormValue("mode")

		if mode != "life" && mode != "rainbow" && mode != "test" && mode != "talsee" && mode != "talsee-icon" && mode != "breadtris" {
            http.Error(w, "Invalid mode", http.StatusBadRequest)
            return
        }

        if err := c.SetMode(mode); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }

        if err := templates.ExecuteTemplate(w, "modes", getPageData(c)); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
        }
    }
}

