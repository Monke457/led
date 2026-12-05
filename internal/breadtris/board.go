package breadtris

const (
    BoardWidth  = 10
    BoardHeight = 20
)

type Cell struct {
    Occupied  bool
    PieceType PieceType
}

type Board struct {
    cells [BoardHeight][BoardWidth]Cell
}

func (b *Board) CanPlace(p *Piece) bool {
	if p.outOfBounds() {
		return false
	}

	for _, cell := range p.Cells() {
		if b.cells[cell.Y][cell.X].Occupied {
			return false
		}
	}

	return true
}
