package critter

import (
	"path/filepath"
	"testing"
	"time"
)

func TestLevelProgression(t *testing.T) {
	p := filepath.Join(t.TempDir(), "save.db")
	s, e := Open(p)
	if e != nil {
		t.Fatal(e)
	}
	st, _ := s.Get()
	for _, g := range Games {
		if _, e = ChallengeFor(st, g, 2, false); e == nil {
			t.Fatal("locked level accepted", g)
		}
		c, e := ChallengeFor(st, g, 1, false)
		if e != nil {
			t.Fatal(e)
		}
		r, e := s.RewardChallenge(c, c.Goal-1)
		if e != nil || r.Cleared || r.State.Levels[g] != 0 {
			t.Fatal("failed run unlocked", g, r, e)
		}
		r, e = s.RewardChallenge(c, c.Goal)
		if e != nil || !r.FirstClear || r.ClearBonus != 17 || r.State.Levels[g] != 1 {
			t.Fatal("first clear", g, r, e)
		}
		r, e = s.RewardChallenge(c, c.Goal)
		if e != nil || r.FirstClear || r.ClearBonus != 0 {
			t.Fatal("replay bonus", g, r, e)
		}
		st = r.State
		next, e := ChallengeFor(st, g, 0, false)
		if e != nil || next.Level != 2 || next.Goal < c.Goal {
			t.Fatal("next level", next, e)
		}
	}
	s.Close()
	s, e = Open(p)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	st, _ = s.Get()
	for _, g := range Games {
		if st.Levels[g] != 1 {
			t.Fatal("lost level", g)
		}
	}
	c, _ := ChallengeFor(st, Find(st.Equipped).Skill, 1, false)
	o := st.Owned[st.Equipped]
	o.Level++
	st.Owned[st.Equipped] = o
	upgraded, _ := ChallengeFor(st, c.Game, 1, false)
	if c.Assist <= 0 || upgraded.Assist <= c.Assist {
		t.Fatal("upgrade does not improve assist")
	}
}

func TestTimedMission(t *testing.T) {
	p := filepath.Join(t.TempDir(), "mission.db")
	s, e := Open(p)
	if e != nil {
		t.Fatal(e)
	}
	if _, e = s.Dispatch("meadow", []string{"miso", "miso"}); e == nil {
		t.Fatal("duplicate team")
	}
	if _, e = s.Dispatch("reef", []string{"miso"}); e == nil {
		t.Fatal("locked destination")
	}
	r, e := s.Dispatch("meadow", []string{"miso"})
	if e != nil || r.State.Mission.Bits != 30 {
		t.Fatal(r, e)
	}
	if _, e = s.ClaimMission(); e == nil {
		t.Fatal("early claim")
	}
	if _, e = s.Dispatch("meadow", []string{"miso"}); e == nil {
		t.Fatal("overlapping mission")
	}
	s.Close()
	s, e = Open(p)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	st, _ := s.Get()
	if st.Mission == nil || st.Mission.Power != 3 {
		t.Fatal("missing mission")
	}
	_, e = s.change(func(st *State, r *Result) error { st.Mission.ReadyAt = time.Now().Unix() - 1; return nil })
	if e != nil {
		t.Fatal(e)
	}
	r, e = s.claimMission(0)
	if e != nil || r.State.Bits != st.Bits+30 || r.State.Dust != st.Dust+2 || r.State.Prestige != 1 || r.State.Mission != nil || r.State.MissionClears["meadow"] != 1 || r.State.MissionMessage == "" {
		t.Fatal(r, e)
	}
	if _, e = s.ClaimMission(); e == nil {
		t.Fatal("double claim")
	}
}

func TestLegacySaveMigration(t *testing.T) {
	s, e := Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	_, e = s.db.Exec("UPDATE players SET data=? WHERE id=1", `{"Bits":837,"Dust":21,"Runs":9,"Owned":{"miso":{"Level":3,"Copies":2}},"Equipped":"miso","Best":{"Sky":20},"Relics":[]}`)
	if e != nil {
		t.Fatal(e)
	}
	st, e := s.Get()
	if e != nil || st.Bits != 837 || st.Dust != 21 || st.Owned["miso"].Level != 3 || st.Best["Sky"] != 20 || st.Levels == nil || st.MissionClears == nil {
		t.Fatal(st, e)
	}
	c, e := ChallengeFor(st, "Sky", 1, false)
	if e != nil {
		t.Fatal(e)
	}
	r, e := s.RewardChallenge(c, c.Goal)
	if e != nil || r.State.Bits <= 837 || r.State.Levels["Sky"] != 1 {
		t.Fatal(r, e)
	}
}

func TestRiskyMission(t *testing.T) {
	s, e := Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	r, e := s.Dispatch("cosmos", []string{"miso"})
	if e != nil || r.State.Mission.Chance != 10 {
		t.Fatal(r, e)
	}
	before := r.State.Bits
	_, e = s.change(func(st *State, r *Result) error { st.Mission.ReadyAt = time.Now().Unix() - 1; return nil })
	if e != nil {
		t.Fatal(e)
	}
	r, e = s.claimMission(99)
	if e != nil || r.State.Bits != before || r.State.Mission != nil || r.State.RestUntil["miso"] <= time.Now().Unix() || r.State.MissionClears["cosmos"] != 0 {
		t.Fatal(r, e)
	}
	if _, e = s.Dispatch("meadow", []string{"miso"}); e == nil {
		t.Fatal("resting critter accepted")
	}
	if _, e = ChallengeFor(r.State, "Sky", 1, false); e != nil {
		t.Fatal("rest must not prevent arcade")
	}
	if MissionChance(35, 35) != 95 || MissionChance(60, 35) != 99 {
		t.Fatal("chance curve")
	}
}
