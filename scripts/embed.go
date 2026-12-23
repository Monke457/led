// Package scripts bundles the LAN helper so a Breadlab binary does not have
// to locate or execute a Python file from its working directory.
package scripts

import _ "embed"

//go:embed share_games.py
var ShareGames string
