package server

import (
	"log"
	"net/http"

	"github.com/coder/websocket"
	"github.com/coder/websocket/wsjson"

	"github.com/Monke457/led/internal/breadtris"
	"github.com/Monke457/led/internal/controller"
)

type BreadtrisInput struct {
	Action string `json:"action"`
}

func breadtrisHandler(c *controller.Controller) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !isAuthenticated(r) {
			w.Header().Set("WWW-Authenticate", `Basic realm="Breadwall"`)
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		conn, err := websocket.Accept(w, r, nil)
		if err != nil {
			log.Printf("Failed to accept WebSocket: %v", err)
			return
		}

		defer conn.CloseNow()
		conn.SetReadLimit(1024)

		log.Println("Breadtris controller connected")
		defer log.Println("Breadtris controller disconnected")

		for {
			var input BreadtrisInput

			if err := wsjson.Read(r.Context(), conn, &input); err != nil {
				return
			}

			var action breadtris.Action

			switch input.Action {
			case "left":
				action = breadtris.MoveLeft
			case "right":
				action = breadtris.MoveRight
			case "down":
				action = breadtris.MoveDown
			case "rotate":
				action = breadtris.RotatePiece
			case "hard_drop":
    			action = breadtris.HardDrop
			case "restart":
    			action = breadtris.RestartGame
			case "hold":
    			action = breadtris.HoldPiece
			default:
				continue
			}

			if !c.SendBreadtrisInput(action) {
				log.Println("Breadtris input queue full")
			}
		}
	}
}
