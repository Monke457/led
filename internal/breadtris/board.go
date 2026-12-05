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

func (b *Board) ClearLines() int {
	writeY := BoardHeight - 1
	cleared := 0

	for readY := BoardHeight - 1; readY >= 0; readY-- {
		full := true

		for _, cell := range b.cells[readY] {
			if !cell.Occupied {
				full = false
				break
			}
		}

		if full {
			cleared++
			continue
		}

		b.cells[writeY] = b.cells[readY]
		writeY--
	}

	for y := writeY; y >= 0; y-- {
		b.cells[y] = [BoardWidth]Cell{}
	}

	return cleared
}
