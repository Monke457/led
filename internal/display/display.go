package display

const (
    Width  = 32
    Height = 32
)

type Pixel struct {
    R uint8
    G uint8
    B uint8
}

type Display interface {
    Render(pixels []Pixel) error
    Clear() error
}
