package main

import (
	"flag"
	"github.com/Monke457/led/critter-chaos/internal/game"
	"github.com/Monke457/led/critter-chaos/internal/server"
	"log"
	"net/http"
	"time"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8090", "listen address")
	db := flag.String("db", "critter.db", "SQLite save path")
	flag.Parse()
	s, e := game.Open(*db)
	if e != nil {
		log.Fatal(e)
	}
	defer s.Close()
	h, e := server.New(s)
	if e != nil {
		log.Fatal(e)
	}
	log.Printf("Critter Chaos at http://%s", *addr)
	log.Fatal((&http.Server{Addr: *addr, Handler: h, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second}).ListenAndServe())
}
