package server

import (
	"html/template"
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
	version, _ := os.ReadFile("bin/deployed-version")

	return PageData{
		Powered: c.IsPowered(),
		Mode: c.GetMode(),
		AppVersion: string(version),
		Modes: []string{"life", "rainbow", "test"},
	}
}

func powerHandler(templates *template.Template, c *controller.Controller) http.HandlerFunc {

    return func(w http.ResponseWriter, r *http.Request) {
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
        mode := r.FormValue("mode")

        if mode != "life" && mode != "rainbow" && mode != "test" {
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

