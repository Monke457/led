package critter

import "errors"

const MaxLevel = 12

// Challenge is the server-issued level and buddy loadout for a single run.
// Scores remain client-reported (this is a local single-player game).
type Challenge struct {
	Game                                   string
	Level, Goal, Assist, Bonus, TrailStage int
	Buddy                                  string
	Rescue, TimeRelic                      bool
}

func ChallengeFor(st State, name string, level int, trail bool) (Challenge, error) {
	valid := false
	for _, g := range Games {
		if g == name {
			valid = true
		}
	}
	if !valid {
		return Challenge{}, errors.New("Invalid game")
	}
	stage := 0
	if trail {
		stage = st.Expedition
		if stage < 1 || stage > 3 || len(st.Relics) != stage-1 {
			return Challenge{}, errors.New("Choose a trail relic first")
		}
		level = stage
	} else {
		unlocked := min(MaxLevel, st.Levels[name]+1)
		if level == 0 {
			level = unlocked
		}
		if level < 1 || level > unlocked {
			return Challenge{}, errors.New("Level not unlocked")
		}
	}
	c := Challenge{Game: name, Level: level, TrailStage: stage, Buddy: st.Equipped, Bonus: Bonus(st, name, trail)}
	buddy := Find(st.Equipped)
	if buddy.Skill == name {
		c.Assist = 2*st.Owned[buddy.ID].Level + 3*buddy.Tier
	}
	switch name {
	case "Sky":
		c.Goal = 4 * (3 + level - 1)
	case "Stack":
		c.Goal = 12 + 4*level
	case "Merge":
		c.Goal = 15 + 10*(level-1)
	case "Wire":
		c.Goal = 12 * (1 + (level-1)/3)
	case "Decode":
		c.Goal = 4 * (3 + level - 1)
	}
	if trail {
		for _, r := range st.Relics {
			if r == "Soft Landing" {
				c.Rescue = true
			}
			if r == "Time Crystal" {
				c.TimeRelic = true
			}
		}
	}
	return c, nil
}
