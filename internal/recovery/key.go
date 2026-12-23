// Package recovery provides the printable save keys shared by Breadlab games.
package recovery

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base32"
	"strings"
)

func New() string {
	var secret [20]byte
	rand.Read(secret[:])
	key := base32.StdEncoding.EncodeToString(secret[:])
	parts := make([]string, 0, 8)
	for i := 0; i < len(key); i += 4 {
		parts = append(parts, key[i:i+4])
	}
	return strings.Join(parts, "-")
}

// Digest keeps Critter's original format, including acceptance of ungrouped keys.
func Digest(key string) []byte {
	normalized := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(key), "-", ""))
	sum := sha256.Sum256([]byte(normalized))
	return sum[:]
}
