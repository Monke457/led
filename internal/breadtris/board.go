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

func (b *Board) Cells() [BoardHeight][BoardWidth]Cell {
    return b.cells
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

func (b *Board) Lock(p *Piece) bool {
	if !b.CanPlace(p) {
		return false
	}

	for _, cell := range p.Cells() {
		b.cells[cell.Y][cell.X].Occupied = true
		b.cells[cell.Y][cell.X].PieceType = p.pieceType
	}

	return true
}
