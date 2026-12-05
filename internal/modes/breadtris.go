package modes

import (
    "github.com/Monke457/led/internal/breadtris"
    "github.com/Monke457/led/internal/display"
)

func BreadtrisFrame(piece *breadtris.Piece, offsetX, offsetY int) []display.Pixel {
    frame := make([]display.Pixel, display.Width*display.Height)

    for _, cell := range piece.Cells() {
        x := cell.X + offsetX
        y := cell.Y + offsetY

        if x < 0 || x >= display.Width ||
            y < 0 || y >= display.Height {
            continue
        }

        frame[y * display.Width + x] =
            display.Pixel{R: 180, G: 0, B: 255}
    }

    return frame
}
