package modes

import (
	"math/rand/v2"

	"github.com/Monke457/led/internal/display"
)

type Life struct {
    cells [display.Height][display.Width]bool
}

func NewLife() *Life {
	l := &Life{}
	l.Seed()
	return l
}

func outOfBounds(x, y int) bool {
	if x < 0 || x >= display.Width {
		return true
	}
	if y < 0 || y >= display.Height {
		return true
	}
	return false
}

var directions = [8][2]int{{-1,-1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}}

func (l *Life) countNeighbours(x, y int) int {
	neighbours := 0

	for _, dir := range directions {
		nx := x + dir[0]
		ny := y + dir[1]

		if outOfBounds(nx, ny) {
			continue
		}

		if l.cells[ny][nx] {
			neighbours++
		}
	}

	return neighbours
}

func (l *Life) Step() {
    var next [display.Height][display.Width]bool

	for y, row := range l.cells {
		for x, cell := range row {
			n := l.countNeighbours(x, y)

			next[y][x] = n == 3 || (cell && n == 2)
		}
	}

    l.cells = next
}

func (l *Life) Seed() {
	for y := range l.cells {
		for x := range l.cells[y] {
			l.cells[y][x] = rand.Float64() < 0.3
		}
	}
}

func (l *Life) Frame() []display.Pixel {
	frame := make([]display.Pixel, display.Width * display.Height)

	for y := range l.cells {
		for x, cell := range l.cells[y] {
			if !cell {
				continue
			}
			i := y*display.Width + x
			frame[i] = display.Pixel{G: 255}
		}
	}
	return frame
}
