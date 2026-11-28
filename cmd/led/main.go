package main

import (
    "log"

    "github.com/Monke457/led/internal/server"
    "github.com/Monke457/led/internal/display"
    "github.com/Monke457/led/internal/controller"
)

func main() {
    d := &display.VirtualDisplay{}
    c := controller.New(d)

    log.Println("Starting Breadwall on port 8080")

    if err := server.Run("127.0.0.1:8080", c); err != nil {
        log.Fatal(err)
    }
}
