package modes

import "github.com/Monke457/led/internal/display"

var talseeLogo = []string{
    ".#.. .... #. .... .... .... ...",
    ".#.. .... #. .... .... .... ...",
    "#### .##. #. .### .##. .##. ...",
    ".#.. ...# #. #... #..# #..# ...",
    ".#.. .### #. .##. #### #### ..#",
    ".#.. #..# #. ...# #... #... .##",
    "..## .### ## ###. .### .### ###",
}

func TalseeFrame(phase int) []display.Pixel {
    frame := make([]display.Pixel, display.Width*display.Height)

    offsetX := (display.Width - len(talseeLogo[0])) / 2
    offsetY := (display.Height - len(talseeLogo)) / 2

    for y, row := range talseeLogo {
        for x, cell := range row {
            if cell != '#' {
                continue
            }

            i := (y+offsetY)*display.Width + x+offsetX
            frame[i] = rainbowColour(x, phase)
        }
    }

    return frame
}
