package critter

import (
	"path/filepath"
	"sync"
	"testing"
)

func TestPersistenceAndRewards(t *testing.T) {
	p := filepath.Join(t.TempDir(), "test.db")
	s, e := Open(p)
	if e != nil {
		t.Fatal(e)
	}
	st, e := s.Get()
	if e != nil || st.Bits != 160 || st.Equipped != "miso" {
		t.Fatalf("fresh %+v %v", st, e)
	}
	r, e := s.Reward("Sky", 20, 0)
	if e != nil || r.Reward != 25 || r.State.Best["Sky"] != 20 {
		t.Fatalf("reward %+v %v", r, e)
	}
	h, e := s.Hatch()
	if e != nil || h.State.Bits != 105 || h.State.Hatches != 1 || Find(h.Hatch).ID == "" {
		t.Fatalf("hatch %+v %v", h, e)
	}
	if _, e = s.Equip(h.Hatch); e != nil {
		t.Fatal(e)
	}
	s.Close()
	s, e = Open(p)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	st, e = s.Get()
	if e != nil || st.Equipped != h.Hatch || st.Bits != 105 || st.Runs != 1 {
		t.Fatalf("reopen %+v %v", st, e)
	}
}
func TestExpedition(t *testing.T) {
	s, e := Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	if _, e = s.Start(); e != nil {
		t.Fatal(e)
	}
	if _, e = s.Reward("Wire", 12, 1); e != nil {
		t.Fatal(e)
	}
	if _, e = s.Reward("Wire", 12, 1); e == nil {
		t.Fatal("stale stage accepted")
	}
	if _, e = s.Reward("Wire", 12, 2); e == nil {
		t.Fatal("missing relic accepted")
	}
	if _, e = s.Relic("Lucky Charm"); e != nil {
		t.Fatal(e)
	}
	if _, e = s.Reward("Wire", 12, 2); e != nil {
		t.Fatal(e)
	}
	if _, e = s.Relic("Time Crystal"); e != nil {
		t.Fatal(e)
	}
	r, e := s.Reward("Decode", 12, 3)
	if e != nil || r.State.Prestige != 1 || r.State.Expedition != 0 {
		t.Fatalf("clear %+v %v", r, e)
	}
}
func TestConcurrentHatchAndUpgrade(t *testing.T) {
	s, e := Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); s.Hatch() }()
	}
	wg.Wait()
	st, _ := s.Get()
	if st.Bits != 0 || st.Hatches != 2 {
		t.Fatalf("overspent %+v", st)
	}
	if _, e = s.Upgrade("missing"); e == nil {
		t.Fatal("unowned upgrade accepted")
	}
	for i := 0; i < 7; i++ {
		s.Reward("Wire", 10, 0)
	}
	r, e := s.Upgrade("miso")
	if e != nil || r.State.Owned["miso"].Level != 2 {
		t.Fatalf("upgrade %+v %v", r, e)
	}
}
func TestTenHatchGuarantee(t *testing.T) {
	s, e := Open(":memory:")
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	for i := 1; i <= 10; i++ {
		s.Reward("Wire", 120, 0)
		r, e := s.Hatch()
		if e != nil {
			t.Fatal(e)
		}
		if i == 10 && Find(r.Hatch).Tier < 2 {
			t.Fatal("guarantee failed")
		}
	}
}

func TestGardenAccrual(t *testing.T) {
	st := Fresh()
	st.GardenAt = 100
	accrue(&st, 3700)
	if st.GardenUnits != 10800 {
		t.Fatalf("expected 3 bits, got %d", st.GardenUnits)
	}
	accrue(&st, 3700+100*3600)
	if st.GardenUnits != 12*3600*3 {
		t.Fatal("garden cap failed")
	}
}
