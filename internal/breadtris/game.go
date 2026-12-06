package breadtris

import "log"

type Game struct {
	board Board
	active *Piece
	gameOver bool
	bag Bag
	next PieceType

	held     PieceType
    hasHeld  bool
    holdUsed bool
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

	case HoldPiece:
    	g.holdPiece()
	}
}

func (g *Game) NextPiece() PieceType {
    return g.next
}

func (g *Game) spawnPiece(pieceType PieceType) bool {
    piece, err := NewPiece(pieceType)
    if err != nil {
        log.Printf("Failed to create new piece: %v", err)
        g.gameOver = true
        g.active = nil
        return false
    }

    if !g.board.CanPlace(piece) {
        g.gameOver = true
        g.active = nil
        return false
    }

    g.active = piece
    return true
}

func (g *Game) spawnNext() {
    if g.spawnPiece(g.next) {
        g.next = g.bag.Next()
    }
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

	g.holdUsed = false

    g.spawnNext()
}

func (g *Game) holdPiece() {
    if g.holdUsed || g.active == nil || g.gameOver {
        return
    }

    current := g.active.Type()

    if !g.hasHeld {
        g.held = current
        g.hasHeld = true

        g.spawnNext()
    } else {
        previous := g.held
        g.held = current

        g.spawnPiece(previous)
    }

    g.holdUsed = true
}

func (g *Game) HeldPiece() (PieceType, bool) {
    return g.held, g.hasHeld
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
