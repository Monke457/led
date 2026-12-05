package breadtris

import "math/rand/v2"

type Bag struct {
	pieces []PieceType
}

func (b *Bag) refill() {
	b.pieces = []PieceType{T, I, O, S, Z, J, L}

	rand.Shuffle(len(b.pieces), func(i, j int) {
		b.pieces[i], b.pieces[j] = b.pieces[j], b.pieces[i]
	})
}

func (b *Bag) Next() PieceType {
	if len(b.pieces) == 0 {
		b.refill()
	}

	piece := b.pieces[0]
	b.pieces = b.pieces[1:]

	return piece
}
