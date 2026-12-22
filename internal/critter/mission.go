package critter

import (
	"errors"
	"fmt"
	"math/rand"
	"time"
)

type MissionRoute struct {
	ID, Name                   string
	Seconds, Power, Bits, Dust int
}

var MissionRoutes = []MissionRoute{
	{"meadow", "Marshmallow Meadow", 30, 3, 30, 2},
	{"forest", "Sugarplum Forest", 120, 15, 75, 5},
	{"cosmos", "Cosmic Cavern", 300, 35, 170, 12},
	{"reef", "Bubblegum Reef", 900, 55, 320, 20},
	{"glacier", "Frosting Glacier", 1800, 75, 550, 35},
	{"moon", "Mooncake Mountains", 3600, 95, 950, 55},
	{"nebula", "Nebula Nursery", 7200, 115, 1600, 85},
	{"dream", "Dreamcore Depths", 14400, 140, 2800, 140},
	{"void", "The Glitter Void", 28800, 165, 4800, 240},
}

type Mission struct {
	Route                     string
	Team                      []string
	Power, Bits, Dust, Chance int
	StartedAt, ReadyAt        int64
}

func MissionChance(power, required int) int {
	if power >= required {
		return min(99, 95+(power-required)/5)
	}
	return max(10, 95*power/required)
}
func TeamPower(st State, team []string) (int, error) {
	if len(team) < 1 || len(team) > 3 {
		return 0, errors.New("Choose 1–3 critters")
	}
	n := 0
	seen := map[string]bool{}
	for _, id := range team {
		o, ok := st.Owned[id]
		if !ok || seen[id] {
			return 0, errors.New("Choose distinct owned critters")
		}
		if st.RestUntil[id] > time.Now().Unix() {
			return 0, errors.New("A critter is recovering")
		}
		seen[id] = true
		n += o.Level*3 + Find(id).Tier*5
	}
	return n, nil
}
func (s *Store) Dispatch(route string, team []string) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		if st.Mission != nil {
			return errors.New("Claim your current expedition first")
		}
		var m MissionRoute
		for i, v := range MissionRoutes {
			if v.ID == route {
				m = v
				if i >= 3 && st.MissionClears[MissionRoutes[i-1].ID] == 0 {
					return errors.New("Clear the previous destination first")
				}
				break
			}
		}
		if m.ID == "" {
			return errors.New("Unknown expedition")
		}
		power, err := TeamPower(*st, team)
		if err != nil {
			return err
		}
		now := time.Now().Unix()
		chance := MissionChance(power, m.Power)
		bonus := min(100, max(0, (power-m.Power)*2))
		st.Mission = &Mission{Route: m.ID, Team: append([]string(nil), team...), Power: power, Bits: m.Bits * (100 + bonus) / 100, Dust: m.Dust, Chance: chance, StartedAt: now, ReadyAt: now + int64(m.Seconds)}
		r.Message = "Critters dispatched! Play other games while they explore."
		return nil
	})
}
func (s *Store) ClaimMission() (Result, error) {
	return s.claimMission(rand.Intn(100))
}
func (s *Store) claimMission(roll int) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		m := st.Mission
		if m == nil {
			return errors.New("No expedition to claim")
		}
		if time.Now().Unix() < m.ReadyAt {
			return errors.New("Your critters are still exploring")
		}
		if m.Chance > 0 && roll >= m.Chance {
			rest := min(int64(3600), max(int64(30), (m.ReadyAt-m.StartedAt)/4))
			for _, id := range m.Team {
				st.RestUntil[id] = time.Now().Unix() + rest
			}
			r.Message = fmt.Sprintf("Expedition failed! No loot. Team rests for %d seconds before another mission (still playable in arcade).", rest)
		} else {
			st.Bits += m.Bits
			st.Dust += m.Dust
			st.MissionClears[m.Route]++
			r.Reward = m.Bits
			r.Message = fmt.Sprintf("Expedition loot: +%d Starbits · +%d Stardust", m.Bits, m.Dust)
			if st.MissionClears[m.Route] == 1 {
				st.Prestige++
				r.Message += " · first clear: permanent +5% arcade rewards"
			}
		}
		st.MissionMessage = r.Message
		st.Mission = nil
		return nil
	})
}
