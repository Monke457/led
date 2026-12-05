package breadtris

type Action int

const (
	MoveLeft Action = iota
	MoveRight
	MoveDown
	RotatePiece
	HardDrop
	RestartGame
)
