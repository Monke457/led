package modes

import (
    "github.com/Monke457/led/internal/breadtris"
    "github.com/Monke457/led/internal/display"
)

func BreadtrisFrame(piece *breadtris.Piece) []display.Pixel {
	frame := make([]display.Pixel, display.Width*display.Height)

    for _, cell := range piece.Cells() {
        if cell.X < 0 || cell.X >= display.Width || 
			cell.Y < 0 || cell.Y >= display.Height {
            continue
        }

        frame[cell.Y * display.Width + cell.X] = display.Pixel{R: 180, G: 0, B: 255}
    }

    return frame
}
