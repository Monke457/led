package display

const (
    baseBrightness = 4
    maxBrightness  = 16
    panelWidth     = 8
    panelCount     = Width / panelWidth
    pixelsPerPanel = panelWidth * Height
)

func brightnessForFrame(pixels []Pixel) int {
    var counts [panelCount]int

    for i, p := range pixels {
        if p.R == 0 && p.G == 0 && p.B == 0 {
            continue
        }

        x := i % Width
        panel := x / panelWidth
        counts[panel]++
    }

    busiest := 0

    for _, count := range counts {
        busiest = max(busiest, count)
    }

    if busiest == 0 {
        return baseBrightness
    }

    budget := pixelsPerPanel * baseBrightness

    return min(maxBrightness, budget/busiest)
}
