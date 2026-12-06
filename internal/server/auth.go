package server

import (
    "crypto/subtle"
    "net/http"
    "os"
)

type Role int

const (
    RoleNone Role = iota
    RoleAdmin
    RolePlayer
)

func passwordMatches(password, expected string) bool {
    return expected != "" &&
        subtle.ConstantTimeCompare([]byte(password), []byte(expected)) == 1
}

func getRole(r *http.Request) Role {
    username, password, ok := r.BasicAuth()

    if !ok {
        return RoleNone
    }

    if username != "" &&
        username == os.Getenv("BREADWALL_USERNAME") &&
        passwordMatches(password, os.Getenv("BREADWALL_PASSWORD")) {
        return RoleAdmin
    }

    if username == "player" &&
        passwordMatches(password, os.Getenv("BREADWALL_PLAYER_PASSWORD")) {
        return RolePlayer
    }

    return RoleNone
}

func unauthorized(w http.ResponseWriter) {
    w.Header().Set("WWW-Authenticate", `Basic realm="Breadwall"`)
    http.Error(w, "Unauthorized", http.StatusUnauthorized)
}

func requireAdmin(w http.ResponseWriter, r *http.Request) bool {
    switch getRole(r) {
    case RoleAdmin:
        return true

    case RolePlayer:
        http.Error(w, "Forbidden", http.StatusForbidden)

    default:
        unauthorized(w)
    }

    return false
}

func requireAuth(w http.ResponseWriter, r *http.Request) bool {
    if getRole(r) == RoleNone {
        unauthorized(w)
        return false
    }

    return true
}
