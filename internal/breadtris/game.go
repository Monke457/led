package breadtris

import "log"

type Game struct {
	board Board
	active *Piece
	gameOver bool
	bag Bag
	next PieceType
}

func NewGame() (*Game, error) {
	g := &Game{}

	piece, err := NewPiece(g.bag.Next())
	if err != nil {
		return nil, err
	}

	g.active = piece
	g.next = g.bag.Next()

	return g, nil
}

func (g *Game) HandleAction(action Action) {
	if action == RestartGame {
		g.Restart()
		return
	}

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

func (g *Game) NextPiece() PieceType {
    return g.next
}

func (g *Game) spawnNext() {
    piece, err := NewPiece(g.next)
    if err != nil {
        log.Printf("Failed to create new piece: %v", err)
        g.gameOver = true
        g.active = nil
        return
    }

    if !g.board.CanPlace(piece) {
        g.gameOver = true
        g.active = nil
        return
    }

    g.active = piece
    g.next = g.bag.Next()
}

func (g *Game) lockAndSpawn() {
    if !g.board.Lock(g.active) {
        log.Printf("Failed to lock active piece.")
        g.gameOver = true
        g.active = nil
        return
    }

    cleared := g.board.ClearLines()

    if cleared > 0 {
        log.Printf("Cleared %d lines!", cleared)
    }

    g.spawnNext()
}

func (g *Game) Snapshot() (Board, *Piece) {
	if g.active == nil {
		return g.board, nil
	}

	piece := *g.active
	return g.board, &piece
}

func (g *Game) Restart() {
	newGame, err := NewGame()
	if err != nil {
		log.Printf("Failed to restart game: %v", err)
		return
	}

	*g = *newGame
}
