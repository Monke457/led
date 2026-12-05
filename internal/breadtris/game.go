package breadtris

import "log"

type Game struct {
    board     Board
    active    *Piece
    gameOver  bool
}

func NewGame() (*Game, error) {
    piece, err := NewPiece(T)
    if err != nil {
        return nil, err
    }

    return &Game{
        active: piece,
    }, nil
}

func (g *Game) HandleAction(action Action) {
    if g.gameOver || g.active == nil {
        return
    }

    switch action {
    case MoveLeft:
        g.active.Move(Left, &g.board)

    case MoveRight:
        g.active.Move(Right, &g.board)

    case RotatePiece:
        g.active.Rotate(&g.board)

    case MoveDown:
        if !g.active.Move(Down, &g.board) {
            g.lockAndSpawn()
        }

    case HardDrop:
        g.active.HardDrop(&g.board)
        g.lockAndSpawn()
    }
}

func (g *Game) lockAndSpawn() {
	if !g.board.Lock(g.active) {
		log.Printf("Failed to lock the active piece %v. Exiting game.", g.active)
		g.gameOver = true
		g.active = nil
		return
	}

    piece, err := NewPiece(T)
    if err != nil {
		log.Printf("Failed to create a new piece %v. Exiting game.", err)
		g.gameOver = true
		g.active = nil
		return
    }

	if g.board.CanPlace(piece) {
		g.active = piece
	} else {
		g.gameOver = true
		g.active = nil
	}
}

func (g *Game) Snapshot() (Board, *Piece) {
    if g.active == nil {
        return g.board, nil
    }

    piece := *g.active
    return g.board, &piece
}
