package server

import (
    "html/template"
    "net/http"

    "github.com/Monke457/led/web"
	"github.com/Monke457/led/internal/controller"
)

func Run(addr string, c *controller.Controller) error {
	templates, err := template.ParseFS(web.Assets, "templates/*.html")

    if err != nil {
        return err
    }

    mux := http.NewServeMux()

    mux.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		err := templates.ExecuteTemplate(w, "index.html", getPageData(c))

        if err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
        }
    })

	mux.HandleFunc("POST /power/{state}", powerHandler(templates, c))

	mux.HandleFunc("POST /mode/", modeHandler(templates, c))

    mux.Handle("/static/", http.FileServer(http.FS(web.Assets)))

    return http.ListenAndServe(addr, mux)
}
