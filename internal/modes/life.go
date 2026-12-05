package modes

import (
	"math/rand/v2"

	"github.com/Monke457/led/internal/display"
)

const historyLimit = 256

type Board [display.Height][display.Width]bool

type Life struct {
    cells   Board
    ages    [display.Height][display.Width]uint8
    history []Board
	stagnantTicks int
}

func NewLife() *Life {
	l := &Life{}
	l.Seed()
	return l
}

var directions = [8][2]int{{-1,-1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}}

func (l *Life) countNeighbours(x, y int) int {
	neighbours := 0

	for _, dir := range directions {
		nx := (x + dir[0] + display.Width) % display.Width
		ny := (y + dir[1] + display.Height) % display.Height

		if l.cells[ny][nx] {
			neighbours++
		}
	}

	return neighbours
}

func colourForAge(age uint8) display.Pixel {
    switch {
    case age == 0:
        return display.Pixel{}
    case age == 1:
        return display.Pixel{G: 255}
    case age <= 4:
        return display.Pixel{G: 255, B: 255}
    case age <= 9:
        return display.Pixel{R: 51, G: 119, B: 255}
    default:
        return display.Pixel{R: 204, G: 68, B: 255}
    }
}

func (l *Life) hasRepeated() bool {
	for _, previous := range l.history {
		if previous == l.cells {
			return true
		}
	}
	return false
}

func (l *Life) rememberGeneration() {
	l.history = append(l.history, l.cells)
	if len(l.history) > historyLimit {
		l.history = l.history[1:]
	}
}

func (l *Life) Step() {
	l.rememberGeneration()

	var next Board
    var nextAges [display.Height][display.Width]uint8

	for y, row := range l.cells {
		for x, cell := range row {
			n := l.countNeighbours(x, y)

  			if n == 3 || (cell && n == 2) {
                next[y][x] = true

                if cell {
                    age := l.ages[y][x] + 1
                    if age > 10 {
                        age = 10
                    }
                    nextAges[y][x] = age
                } else {
                    nextAges[y][x] = 1
                }
            }
		}
	}

	l.cells = next
	l.ages = nextAges

	if l.hasRepeated() {
		l.stagnantTicks++
	} else {
		l.stagnantTicks = 0
	}

	if l.stagnantTicks >= 50 {
		l.Seed()
	}
}

func (l *Life) Seed() {
    for y := range l.cells {
        for x := range l.cells[y] {
            alive := rand.Float64() < 0.3
            l.cells[y][x] = alive

            if alive {
                l.ages[y][x] = 1
            } else {
                l.ages[y][x] = 0
            }
        }
    }
	l.history = nil
	l.stagnantTicks = 0
}

func (l *Life) Frame() []display.Pixel {
	frame := make([]display.Pixel, display.Width * display.Height)

	for y := range l.cells {
		for x, cell := range l.cells[y] {
			if !cell {
				continue
			}
			i := y*display.Width + x
			frame[i] = colourForAge(l.ages[y][x])
		}
	}
	return frame
}
