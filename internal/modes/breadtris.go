package modes

import (
    "github.com/Monke457/led/internal/breadtris"
    "github.com/Monke457/led/internal/display"
)

var pieceColours = map[breadtris.PieceType]display.Pixel{
    breadtris.T: {R: 180, G: 0, B: 255},
    breadtris.I: {R: 0, G: 255, B: 255},
    breadtris.O: {R: 255, G: 255, B: 0},
    breadtris.S: {R: 0, G: 255, B: 0},
    breadtris.Z: {R: 255, G: 0, B: 0},
    breadtris.J: {R: 0, G: 0, B: 255},
    breadtris.L: {R: 255, G: 128, B: 0},
}

func renderCell(frame []display.Pixel, x, y int, colour display.Pixel) {
    if x < 0 || x >= display.Width || y < 0 || y >= display.Height {
        return
    }

    frame[y*display.Width+x] = colour
}

func BreadtrisFrame(board *breadtris.Board, piece *breadtris.Piece, offsetX, offsetY int) []display.Pixel {
    frame := make([]display.Pixel, display.Width*display.Height)

    // Render locked cells
    for y, row := range board.Cells() {
        for x, cell := range row {
            if !cell.Occupied {
                continue
            }
            renderCell(frame, x + offsetX, y + offsetY, pieceColours[cell.PieceType])
        }
    }

    // Render active piece
    if piece != nil {
        for _, cell := range piece.Cells() {
            renderCell(frame, cell.X + offsetX, cell.Y + offsetY, pieceColours[piece.Type()])
        }
    }

    return frame
}
