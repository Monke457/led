package critter

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math/rand"
	"sync"
	"time"

	_ "github.com/mattn/go-sqlite3"
)

type Creature struct {
	ID, Name, Rarity, Species, Color, Accent, Skill string
	Tier                                            int
}

var Creatures = []Creature{
	{"miso", "Miso", "Common", "cat", "#f8b75e", "#fff2cc", "Sky", 0},
	{"boba", "Boba", "Common", "bun", "#dfb8ee", "#fff0f9", "Stack", 0},
	{"mochi", "Mochi", "Common", "blob", "#f5a9c3", "#fff3dd", "Merge", 0},
	{"pip", "Pip", "Common", "frog", "#9edb85", "#f7f4af", "Wire", 0},
	{"sprout", "Sprout", "Uncommon", "plant", "#83d9ab", "#f8e5a6", "Decode", 1},
	{"tofu", "Tofu", "Uncommon", "bear", "#9edbf5", "#fff5d4", "Merge", 1},
	{"pebble", "Pebble", "Uncommon", "bot", "#b6accd", "#86f1eb", "Stack", 1},
	{"peach", "Peach", "Rare", "fox", "#ff9b91", "#fff0cc", "Sky", 2},
	{"fizz", "Fizz", "Rare", "axolotl", "#6dd8e9", "#f791bc", "Wire", 2},
	{"orbit", "Orbit", "Rare", "bot", "#9a9bff", "#ffe592", "Decode", 2},
	{"luma", "Luma", "Epic", "bat", "#b3a0ff", "#fa9de1", "Sky", 3},
	{"marsh", "Marsh", "Epic", "dragon", "#88e4ba", "#fff09f", "Merge", 3},
	{"sundae", "Sundae", "Epic", "bun", "#f9a3d9", "#9bf6fa", "Stack", 3},
	{"sol", "Sol", "Legendary", "lion", "#ffcd5f", "#fff6af", "Wire", 4},
	{"nova", "Nova", "Legendary", "dragon", "#fb8f99", "#ffe577", "Decode", 4},
	{"void", "Voidling", "Cosmic", "cat", "#7765cb", "#9af6ff", "Sky", 5},
	{"astra", "Astra", "Cosmic", "axolotl", "#e2b5ff", "#a0f9ef", "Merge", 5},
	{"cosmo", "Cosmo", "Cosmic", "bot", "#61d9e8", "#ffd9fb", "Stack", 5},
}
var Games = []string{"Sky", "Stack", "Merge", "Wire", "Decode"}
var Weights = []int{550, 250, 130, 50, 17, 3}

const EggCost = 80

type Owned struct {
	Level  int
	Copies int
}
type State struct {
	Bits, Dust, XP, Runs, Hatches, Prestige int
	Owned                                   map[string]Owned
	Equipped                                string
	Best                                    map[string]int
	Expedition                              int
	Relics                                  []string
	GardenAt                                int64
	GardenUnits                             int64
	Levels                                  map[string]int
	Mission                                 *Mission
	MissionClears                           map[string]int
	TrailMessage                            string
	MissionMessage                          string
	TrailBest, TrailRun                     int
	TrailRelicPending                       bool
	RestUntil                               map[string]int64
}
type Result struct {
	State      State
	Message    string
	Hatch      string
	Reward     int
	Duplicate  bool
	Cleared    bool
	FirstClear bool
	ClearBonus int
}
type Store struct {
	db *sql.DB
	mu sync.Mutex
}

func Fresh() State {
	return State{Bits: 160, GardenAt: time.Now().Unix(), Owned: map[string]Owned{"miso": {1, 1}}, Equipped: "miso", Best: map[string]int{}, Relics: []string{}, Levels: map[string]int{}, MissionClears: map[string]int{}, RestUntil: map[string]int64{}}
}
func Open(path string) (*Store, error) {
	db, e := sql.Open("sqlite3", path)
	if e != nil {
		return nil, e
	}
	db.SetMaxOpenConns(1)
	if _, e = db.Exec("PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS save (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL)"); e != nil {
		db.Close()
		return nil, e
	}
	s := &Store{db: db}
	b, _ := json.Marshal(Fresh())
	_, e = db.Exec("INSERT OR IGNORE INTO save VALUES (1,?)", string(b))
	if e != nil {
		db.Close()
		return nil, e
	}
	return s, nil
}
func (s *Store) Close() error { return s.db.Close() }
func (s *Store) Get() (State, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	st, e := s.read()
	if e == nil {
		accrue(&st, time.Now().Unix())
	}
	return st, e
}
func (s *Store) read() (State, error) {
	var raw string
	var st State
	e := s.db.QueryRow("SELECT data FROM save WHERE id=1").Scan(&raw)
	if e == nil {
		e = json.Unmarshal([]byte(raw), &st)
		if st.Levels == nil {
			st.Levels = map[string]int{}
		}
		if st.MissionClears == nil {
			st.MissionClears = map[string]int{}
		}
		if st.RestUntil == nil {
			st.RestUntil = map[string]int64{}
		}
		if st.Relics == nil {
			st.Relics = []string{}
		}
	}
	return st, e
}
func (s *Store) change(fn func(*State, *Result) error) (Result, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	st, e := s.read()
	if e != nil {
		return Result{}, e
	}
	accrue(&st, time.Now().Unix())
	r := Result{}
	if e = fn(&st, &r); e != nil {
		return r, e
	}
	b, e := json.Marshal(st)
	if e != nil {
		return r, e
	}
	if _, e = s.db.Exec("UPDATE save SET data=? WHERE id=1", string(b)); e != nil {
		return r, e
	}
	r.State = st
	return r, nil
}
func Find(id string) Creature {
	for _, c := range Creatures {
		if c.ID == id {
			return c
		}
	}
	return Creature{}
}
func (s *Store) Hatch() (Result, error) {
	return s.change(func(st *State, r *Result) error {
		if st.Bits < EggCost {
			return errors.New("Not enough Starbits")
		}
		st.Bits -= EggCost
		st.Hatches++
		roll := rand.Intn(1000)
		tier := 0
		for _, w := range Weights {
			if roll < w {
				break
			}
			roll -= w
			tier++
		}
		// One deterministic rare-or-better hatch every tenth egg.
		if st.Hatches%10 == 0 && tier < 2 {
			tier = 2
		}
		pool := []Creature{}
		for _, c := range Creatures {
			if c.Tier == tier {
				pool = append(pool, c)
			}
		}
		c := pool[rand.Intn(len(pool))]
		o, ok := st.Owned[c.ID]
		if ok {
			o.Copies++
			st.Dust += 5 + c.Tier*3
			r.Duplicate = true
		} else {
			o = Owned{1, 1}
		}
		st.Owned[c.ID] = o
		r.Hatch = c.ID
		r.Message = "Hatched " + c.Name + "!"
		return nil
	})
}
func (s *Store) Equip(id string) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		if _, ok := st.Owned[id]; !ok {
			return errors.New("Critter not owned")
		}
		st.Equipped = id
		r.Message = "Buddy equipped"
		return nil
	})
}
func (s *Store) Upgrade(id string) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		o, ok := st.Owned[id]
		if !ok {
			return errors.New("Critter not owned")
		}
		if o.Level >= 10 {
			return errors.New("Max level")
		}
		cost := o.Level * 5
		if st.Dust < cost {
			return errors.New("Not enough Stardust")
		}
		st.Dust -= cost
		o.Level++
		st.Owned[id] = o
		r.Message = "Level up!"
		return nil
	})
}
func Bonus(st State, name string, expedition bool) int {
	c := Find(st.Equipped)
	o := st.Owned[c.ID]
	b := st.Prestige * 5
	if c.Skill == name {
		b += 10 + c.Tier*5 + o.Level*3
	}
	for _, r := range st.Relics {
		if expedition && r == "Lucky Charm" {
			b += 12
		}
	}
	return b
}
func (s *Store) Reward(name string, score int, stage int) (Result, error) {
	return s.reward(name, score, stage, nil)
}
func (s *Store) RewardChallenge(c Challenge, score int) (Result, error) {
	return s.reward(c.Game, score, c.TrailStage, &c)
}
func (s *Store) reward(name string, score int, stage int, challenge *Challenge) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		expedition := stage != 0
		valid := false
		for _, g := range Games {
			if g == name {
				valid = true
			}
		}
		if !valid || score < 0 || score > 10000 {
			return errors.New("Invalid score")
		}
		if expedition && (st.Expedition != stage || stage < 1 || stage > TrailLength || st.TrailRelicPending || (challenge != nil && challenge.TrailRun != st.TrailRun)) {
			return errors.New("Expedition not ready")
		}
		bits := 3 + score
		if bits > 120 {
			bits = 120
		}
		pct := Bonus(*st, name, expedition)
		if challenge != nil {
			pct = challenge.Bonus
		}
		bits = bits * (100 + pct) / 100
		st.Bits += bits
		st.XP += score + 5
		st.Runs++
		if score > st.Best[name] {
			st.Best[name] = score
		}
		if score >= 10 {
			st.Dust++
		}
		if challenge != nil {
			r.Cleared = score >= challenge.Goal
			if !expedition && r.Cleared && challenge.Level == st.Levels[name]+1 {
				st.Levels[name] = challenge.Level
				r.FirstClear = true
				r.ClearBonus = 12 + challenge.Level*5
				st.Bits += r.ClearBonus
				st.Dust += 1 + challenge.Level/3
				r.Message = fmt.Sprintf("Level %d cleared! First clear +%d Starbits · +%d Stardust", challenge.Level, r.ClearBonus, 1+challenge.Level/3)
			} else if !expedition && r.Cleared {
				r.Message = fmt.Sprintf("Level %d cleared again!", challenge.Level)
			}
		}
		if expedition {
			// Each stage must meet its full challenge goal; failed runs end the trail.
			target := 8
			if challenge != nil {
				target = challenge.Goal
			}
			if score < target {
				st.Expedition = 0
				st.Relics = []string{}
				st.TrailRelicPending = false
				r.Message = fmt.Sprintf("Trail ended at stage %d · score %d / %d. Loot kept; best %d, retry boost +%d.", stage, score, target, st.TrailBest, min(24, st.TrailBest/5))
			} else {
				first := stage > st.TrailBest
				if first {
					st.TrailBest = stage
				}
				bonus := 5 + stage/2
				dust := 1 + stage/10
				if stage%5 == 0 && first {
					bonus += 30 + stage*2
					dust += 5
					st.Prestige++
				}
				if stage == TrailLength && first {
					bonus += 1000
					dust += 100
				}
				st.Bits += bonus
				st.Dust += dust
				r.ClearBonus += bonus
				r.Message = fmt.Sprintf("Stage %d cleared! +%d bonus Starbits · +%d Stardust. Best: %d.", stage, bonus, dust, st.TrailBest)
				if stage == TrailLength {
					st.Expedition = 0
					st.Relics = []string{}
					st.TrailRelicPending = false
					r.Message = "Trail conquered! " + r.Message
				} else {
					st.Expedition++
					st.TrailRelicPending = stage%5 == 0
				}
			}
			st.TrailMessage = r.Message
		}

		if r.Message == "" {
			r.Message = fmt.Sprintf("+%d Starbits", bits)
		}
		r.Reward = bits + r.ClearBonus
		return nil
	})
}
func (s *Store) Start() (Result, error) {
	return s.change(func(st *State, r *Result) error {
		if st.Expedition != 0 {
			return errors.New("Expedition already active")
		}
		st.Expedition = 1
		st.TrailRun++
		st.TrailRelicPending = false
		st.Relics = []string{}
		r.Message = "Arcade trail begun · clear each full challenge to advance."
		st.TrailMessage = r.Message
		return nil
	})
}
func (s *Store) Relic(name string) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		if st.Expedition < 2 || !st.TrailRelicPending {
			return errors.New("No relic choice available")
		}
		if name != "Lucky Charm" && name != "Soft Landing" && name != "Time Crystal" && name != "Power Pollen" {
			return errors.New("Unknown relic")
		}
		st.Relics = append(st.Relics, name)
		st.TrailRelicPending = false
		r.Message = "Relic acquired"
		st.TrailMessage = r.Message
		return nil
	})
}

// Garden income is measured in bit-seconds so fractions survive ordinary saves.
func GardenRate(st State) int64 {
	var rate int64
	for id, o := range st.Owned {
		rate += int64(2 + Find(id).Tier + o.Level)
	}
	return rate
}
func accrue(st *State, now int64) {
	if st.GardenAt == 0 {
		st.GardenAt = now
		return
	}
	delta := now - st.GardenAt
	if delta < 0 {
		return
	}
	rate := GardenRate(*st)
	const window int64 = 12 * 3600
	if delta > window {
		delta = window
	}
	st.GardenUnits += delta * rate
	if max := window * rate; st.GardenUnits > max {
		st.GardenUnits = max
	}
	st.GardenAt = now
}
func (s *Store) ClaimGarden() (Result, error) {
	return s.change(func(st *State, r *Result) error {
		bits := st.GardenUnits / 3600
		if bits < 1 {
			return errors.New("No Starbits ready yet")
		}
		st.GardenUnits %= 3600
		st.Bits += int(bits)
		r.Reward = int(bits)
		r.Message = fmt.Sprintf("Garden harvest: +%d Starbits", bits)
		return nil
	})
}

// EndTrail records a deliberate forfeit without charging or destroying anything.
func (s *Store) EndTrail(c Challenge) (Result, error) {
	return s.change(func(st *State, r *Result) error {
		if c.TrailStage == 0 || st.Expedition != c.TrailStage || st.TrailRun != c.TrailRun {
			return errors.New("Trail is no longer active")
		}
		st.Expedition = 0
		st.Relics = []string{}
		st.TrailRelicPending = false
		r.Message = fmt.Sprintf("Trail abandoned. Best stage %d; all loot kept.", st.TrailBest)
		st.TrailMessage = r.Message
		return nil
	})
}
