package critter

import (
	"errors"
	"fmt"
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
}

type Mission struct {
	Route              string
	Team               []string
	Power, Bits, Dust  int
	StartedAt, ReadyAt int64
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
		for _, v := range MissionRoutes {
			if v.ID == route {
				m = v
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
		if power < m.Power {
			return fmt.Errorf("Need %d team power, have %d", m.Power, power)
		}
		now := time.Now().Unix()
		bonus := min(100, (power-m.Power)*2)
		st.Mission = &Mission{Route: m.ID, Team: append([]string(nil), team...), Power: power, Bits: m.Bits * (100 + bonus) / 100, Dust: m.Dust, StartedAt: now, ReadyAt: now + int64(m.Seconds)}
		r.Message = "Critters dispatched! Play other games while they explore."
		return nil
	})
}
func (s *Store) ClaimMission() (Result, error) {
	return s.change(func(st *State, r *Result) error {
		m := st.Mission
		if m == nil {
			return errors.New("No expedition to claim")
		}
		if time.Now().Unix() < m.ReadyAt {
			return errors.New("Your critters are still exploring")
		}
		st.Bits += m.Bits
		st.Dust += m.Dust
		st.MissionClears[m.Route]++
		r.Reward = m.Bits
		r.Message = fmt.Sprintf("Expedition loot: +%d Starbits · +%d Stardust", m.Bits, m.Dust)
		if st.MissionClears[m.Route] == 1 {
			st.Prestige++
			r.Message += " · first clear: permanent +5% arcade rewards"
		}
		st.MissionMessage = r.Message
		st.Mission = nil
		return nil
	})
}
