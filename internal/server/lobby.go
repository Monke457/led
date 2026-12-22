package server

import (
	"crypto/rand"
	"sync"
	"time"
)

const (
	maxPlayers    = 3
	minPlayers    = 2
	playerTimeout = 30 * time.Second
)

type LobbyPlayer struct {
	ID       string
	Name     string
	Ready    bool
	LastSeen time.Time
}

type Lobby struct {
	mu      sync.Mutex
	players [maxPlayers]LobbyPlayer
	started bool
}

type LobbySlot struct {
	Number int
	Name   string
	Ready  bool
	You    bool
}

type LobbyData struct {
	Slots   [maxPlayers]LobbySlot
	Count   int
	Joined  bool
	Ready   bool
	Started bool
}

func (l *Lobby) Join(id, name string) (string, bool) {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	l.expirePlayers(now)

	// Already joined
	for i := range l.players {
		if id != "" && l.players[i].ID == id {
			l.players[i].LastSeen = now
			return id, true
		}
	}

	if l.started {
		return "", false
	}

	// Find an available slot
	for i := range l.players {
		if l.players[i].ID == "" {
			newID := rand.Text()

			l.players[i] = LobbyPlayer{ID: newID, Name: name, LastSeen: now}

			return newID, true
		}
	}

	return "", false
}

func (l *Lobby) Leave(id string) {
	l.mu.Lock()
	defer l.mu.Unlock()

	l.expirePlayers(time.Now())

	for i := range l.players {
		if id != "" && l.players[i].ID == id {
			l.players[i] = LobbyPlayer{}
			l.playerRemoved()
			return
		}
	}
}

func (l *Lobby) SetReady(id string, ready bool) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	l.expirePlayers(now)

	if l.started {
		return false
	}

	for i := range l.players {
		if id != "" && l.players[i].ID == id {
			l.players[i].Ready = ready
			l.players[i].LastSeen = now

			l.checkStart()

			return true
		}
	}

	return false
}

func (l *Lobby) Snapshot(id string) LobbyData {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	l.expirePlayers(now)

	var data LobbyData
	data.Started = l.started

	for i := range l.players {
		player := &l.players[i]
		isYou := id != "" && player.ID == id

		if isYou {
			player.LastSeen = now
			data.Joined = true
			data.Ready = player.Ready
		}

		data.Slots[i] = LobbySlot{
			Number: i + 1,
			Name:   player.Name,
			Ready:  player.Ready,
			You:    isYou,
		}

		if player.ID != "" {
			data.Count++
		}
	}

	return data
}

func (l *Lobby) expirePlayers(now time.Time) {
	removed := false

	for i := range l.players {
		player := &l.players[i]

		if player.ID != "" &&
			now.Sub(player.LastSeen) >= playerTimeout {

			*player = LobbyPlayer{}
			removed = true
		}
	}

	if removed {
		l.playerRemoved()
	}
}

func (l *Lobby) checkStart() {
	if l.started {
		return
	}

	count := 0

	for _, player := range l.players {
		if player.ID == "" {
			continue
		}

		count++

		if !player.Ready {
			return
		}
	}

	if count >= minPlayers {
		l.started = true
	}
}

func (l *Lobby) playerRemoved() {
	if l.started {
		l.started = false

		for i := range l.players {
			l.players[i].Ready = false
		}
	} else {
		l.checkStart()
	}
}
