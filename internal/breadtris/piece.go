package breadtris

import (
	"fmt"
	"log"
)

type Direction int
type RotationalState int
type PieceType int
type Geometry [4]Point

const (
	Left Direction = iota
	Right
	Down
	None
)

const (
	D0 RotationalState = iota
	D90
	D180
	D270
)

const (
	T PieceType = iota
	I
	O
	S
	Z
	J
	L
)

type Point struct {
	X int
	Y int
}

type Piece struct {
	x         int
	y         int
	rotation  RotationalState
	pieceType PieceType
}

var shapes = map[PieceType][4]Geometry{
	T: {
		D0:   {{-1, 0}, {0, 0}, {1, 0}, {0, 1}},
		D90:  {{-1, 0}, {0, -1}, {0, 0}, {0, 1}},
		D180: {{-1, 0}, {0, -1}, {1, 0}, {0, 0}},
		D270: {{0, 0}, {0, -1}, {1, 0}, {0, 1}},
	},
	L: {
		D0:   {{-1, 0}, {0, 0}, {1, 0}, {1, -1}},
		D90:  {{0, -1}, {0, 0}, {0, 1}, {1, 1}},
		D180: {{-1, 1}, {-1, 0}, {0, 0}, {1, 0}},
		D270: {{-1, -1}, {0, -1}, {0, 0}, {0, 1}},
	},
	I: {
		D0:   {{-1, 0}, {0, 0}, {1, 0}, {2, 0}},
		D90:  {{1, -1}, {1, 0}, {1, 1}, {1, 2}},
		D180: {{-1, 1}, {0, 1}, {1, 1}, {2, 1}},
		D270: {{0, -1}, {0, 0}, {0, 1}, {0, 2}},
	},
	O: {
		D0:   {{0, -1}, {1, -1}, {0, 0}, {1, 0}},
		D90:  {{0, -1}, {1, -1}, {0, 0}, {1, 0}},
		D180: {{0, -1}, {1, -1}, {0, 0}, {1, 0}},
		D270: {{0, -1}, {1, -1}, {0, 0}, {1, 0}},
	},
	S: {
		D0:   {{0, -1}, {1, -1}, {-1, 0}, {0, 0}},
		D90:  {{1, 0}, {1, 1}, {0, -1}, {0, 0}},
		D180: {{0, 1}, {-1, 1}, {1, 0}, {0, 0}},
		D270: {{-1, 0}, {-1, -1}, {0, 1}, {0, 0}},
	},
	Z: {
		D0:   {{-1, -1}, {0, -1}, {0, 0}, {1, 0}},
		D90:  {{1, -1}, {1, 0}, {0, 0}, {0, 1}},
		D180: {{1, 1}, {0, 1}, {0, 0}, {-1, 0}},
		D270: {{-1, 1}, {-1, 0}, {0, 0}, {0, -1}},
	},
	J: {
		D0:   {{-1, -1}, {-1, 0}, {0, 0}, {1, 0}},
		D90:  {{1, -1}, {0, -1}, {0, 0}, {0, 1}},
		D180: {{1, 1}, {1, 0}, {0, 0}, {-1, 0}},
		D270: {{-1, 1}, {0, 1}, {0, 0}, {0, -1}},
	},
}

func NewPiece(pieceType PieceType) (*Piece, error) {
	if _, ok := shapes[pieceType]; !ok {
		return nil, fmt.Errorf("Undefined piece type %v", pieceType)
	}

	return &Piece{
		x:         4,
		y:         1,
		rotation:  D0,
		pieceType: pieceType,
	}, nil
}

func (p *Piece) Cells() [4]Point {
	shape := shapes[p.pieceType][p.rotation]

	for i := range shape {
		shape[i].X += p.x
		shape[i].Y += p.y
	}

	return shape
}

func (p *Piece) Type() PieceType {
	return p.pieceType
}

func (p *Piece) outOfBounds() bool {
	for _, point := range p.Cells() {
		if point.X < 0 || point.X >= BoardWidth || point.Y < 0 || point.Y >= BoardHeight {
			return true
		}
	}
	return false
}

func (p *Piece) Move(dir Direction, board *Board) bool {
	dx, dy := 0, 0

	switch dir {
	case Left:
		dx = -1
	case Right:
		dx = 1
	case Down:
		dy = 1
	default:
		log.Printf("Unable to move piece. Unknown direction %v", dir)
		return false
	}

	newPiece := *p
	newPiece.x += dx
	newPiece.y += dy

	if !board.CanPlace(&newPiece) {
		return false
	}

	*p = newPiece

	return true
}

func (p *Piece) Rotate(board *Board) bool {
	newPiece := *p

	switch newPiece.rotation {
	case D0:
		newPiece.rotation = D90
	case D90:
		newPiece.rotation = D180
	case D180:
		newPiece.rotation = D270
	case D270:
		newPiece.rotation = D0
	default:
		log.Printf("Unknown rotational state %v. Aborting rotation", newPiece.rotation)
		return false
	}

	if !board.CanPlace(&newPiece) {
		return false
	}

	*p = newPiece

	return true
}

func (p *Piece) HardDrop(board *Board) int {
	moves := 0
	for p.Move(Down, board) {
		moves++
	}
	return moves
}

func (p *Piece) LandingCells(board *Board) [4]Point {
    ghost := *p
    ghost.HardDrop(board)

    return ghost.Cells()
}
