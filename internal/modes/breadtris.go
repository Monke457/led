package modes

import (
	"github.com/Monke457/led/internal/breadtris"
	"github.com/Monke457/led/internal/display"
)

var backgroundColour = display.Pixel{R: 90, G: 90, B: 90}
var ghostColour = display.Pixel{R: 180, G: 180, B: 180}

var pieceColours = map[breadtris.PieceType]display.Pixel{
	breadtris.T: {R: 180, G: 0, B: 255},
	breadtris.I: {R: 0, G: 255, B: 255},
	breadtris.O: {R: 255, G: 255, B: 0},
	breadtris.S: {R: 0, G: 255, B: 0},
	breadtris.Z: {R: 255, G: 0, B: 0},
	breadtris.J: {R: 0, G: 0, B: 255},
	breadtris.L: {R: 255, G: 128, B: 0},
}

func dimColour(colour display.Pixel) display.Pixel {
    return display.Pixel{
        R: colour.R / 10,
        G: colour.G / 10,
        B: colour.B / 10,
    }
}

func renderCell(frame []display.Pixel, x, y int, colour display.Pixel) {
	if x < 0 || x >= display.Width || y < 0 || y >= display.Height {
		return
	}

	frame[y*display.Width+x] = colour
}

func BreadtrisFrame(board *breadtris.Board, piece *breadtris.Piece, next breadtris.PieceType,
    held breadtris.PieceType, hasHeld bool, offsetX, offsetY int) []display.Pixel {

	frame := make([]display.Pixel, display.Width*display.Height)

	// Playing field
	//renderBackground(frame, offsetX, offsetY, breadtris.BoardWidth, breadtris.BoardHeight)

	// Hold area
	//renderBackground(frame, offsetX, offsetY-6, 4, 4)

	// Next piece area
	//renderBackground(frame, offsetX+6, offsetY-6, 4, 4)

	// Render locked cells
	for y, row := range board.Cells() {
		for x, cell := range row {
			if !cell.Occupied {
				continue
			}
			renderCell(frame, x+offsetX, y+offsetY, pieceColours[cell.PieceType])
		}
	}

	// Render ghost piece
	if piece != nil {
		colour := dimColour(pieceColours[piece.Type()])

		for _, cell := range piece.LandingCells(board) {
			renderCell(frame, cell.X + offsetX, cell.Y + offsetY, colour)
		}
	}

	// Render active piece
	if piece != nil {
		for _, cell := range piece.Cells() {
			renderCell(frame, cell.X+offsetX, cell.Y+offsetY, pieceColours[piece.Type()])
		}
	}

	if piece != nil {
		renderPiecePreview(frame, next, offsetX + 6, offsetY - 6)
	}

	if hasHeld {
		renderPiecePreview(frame, held, offsetX, offsetY - 6)
	}

	return frame
}

func renderPiecePreview(frame []display.Pixel, pieceType breadtris.PieceType, offsetX, offsetY int) {
    piece, err := breadtris.NewPiece(pieceType)
    if err != nil {
        return
    }

    cells := piece.Cells()

    minX, maxX := cells[0].X, cells[0].X
    minY, maxY := cells[0].Y, cells[0].Y

    for _, cell := range cells {
        minX = min(minX, cell.X)
        maxX = max(maxX, cell.X)
        minY = min(minY, cell.Y)
        maxY = max(maxY, cell.Y)
    }

    width := maxX - minX + 1
    height := maxY - minY + 1

    // Centre the piece within a 4x4 preview area
    paddingX := (4 - width) / 2
    paddingY := (4 - height) / 2

    for _, cell := range cells {
        renderCell(frame, offsetX + cell.X - minX + paddingX, offsetY + cell.Y - minY + paddingY, pieceColours[pieceType])
    }
}
 
func renderBackground(frame []display.Pixel, offsetX, offsetY int, width, height int) {
    for y := 0; y < height; y++ {
        for x := 0; x < width; x++ {
            renderCell(frame, offsetX + x, offsetY + y, backgroundColour)
        }
    }
}
