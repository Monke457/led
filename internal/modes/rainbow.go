package modes

import "github.com/Monke457/led/internal/display"

func rainbowColour(x, phase int) display.Pixel {
    hue := (x*48 + phase*24) % 1536
    v := uint8(hue % 256)

    switch hue / 256 {
    case 0:
        return display.Pixel{R: 255, G: v}
    case 1:
        return display.Pixel{R: 255 - v, G: 255}
    case 2:
        return display.Pixel{G: 255, B: v}
    case 3:
        return display.Pixel{G: 255 - v, B: 255}
    case 4:
        return display.Pixel{R: v, B: 255}
    default:
        return display.Pixel{R: 255, B: 255 - v}
    }
}

func RainbowFrame(phase int) []display.Pixel {
    frame := make([]display.Pixel, display.Width*display.Height)

    for y := 0; y < display.Height; y++ {
        for x := 0; x < display.Width; x++ {
            if y % 4 == 0 {
                frame[y*display.Width+x] = rainbowColour(x+y, phase)
            }
        }
    }

    return frame
}
