package critter

import "errors"

const MaxLevel = 12
const TrailLength = 100

type Challenge struct {
	Game                                                                      string
	Level, Goal, Assist, Bonus, TrailStage, TrailRun, RescueCount, TimeRelics int
	Buddy                                                                     string
	Rescue, TimeRelic                                                         bool
}

func TrailGames(stage int) []string {
	if stage < 1 {
		return nil
	}
	i := (stage - 1) % len(Games)
	return []string{Games[i], Games[(i+2)%len(Games)]}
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
		if stage < 1 || stage > TrailLength || st.TrailRelicPending {
			return Challenge{}, errors.New("Choose a trail relic or start a trail first")
		}
		allowed := TrailGames(stage)
		if name != allowed[0] && name != allowed[1] {
			return Challenge{}, errors.New("Choose one of this stage's challenges")
		}
		level = 1 + (stage-1)/5
	} else {
		unlocked := min(MaxLevel, st.Levels[name]+1)
		if level == 0 {
			level = unlocked
		}
		if level < 1 || level > unlocked {
			return Challenge{}, errors.New("Level not unlocked")
		}
	}
	c := Challenge{Game: name, Level: level, TrailStage: stage, TrailRun: st.TrailRun, Buddy: st.Equipped, Bonus: Bonus(st, name, trail)}
	buddy := Find(st.Equipped)
	if buddy.Skill == name {
		c.Assist = 2*st.Owned[buddy.ID].Level + 3*buddy.Tier
	}
	if trail {
		c.Assist += min(24, st.TrailBest/5)
		for _, r := range st.Relics {
			switch r {
			case "Soft Landing":
				c.RescueCount++
			case "Time Crystal":
				c.TimeRelics++
			case "Power Pollen":
				c.Assist += 3
			}
		}
		c.RescueCount = min(3, c.RescueCount)
		c.TimeRelics = min(4, c.TimeRelics)
		c.Rescue = c.RescueCount > 0
		c.TimeRelic = c.TimeRelics > 0
	}
	switch name {
	case "Sky":
		c.Goal = 4 * (5 + level - 1)
	case "Stack":
		c.Goal = 20 + 5*level
	case "Merge":
		c.Goal = 30 + 12*(level-1)
	case "Wire":
		c.Goal = 12 * (1 + (level-1)/2)
	case "Decode":
		c.Goal = 4 * (4 + level - 1)
	}
	return c, nil
}
