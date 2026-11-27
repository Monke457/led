package display

import (
    "fmt"
    "log"
)

type VirtualDisplay struct {}

// Anti-monkey-business check: ensure VirtualDisplay satisfies
// the Display interface at compile time.
var _ Display = (*VirtualDisplay)(nil) 

func (d *VirtualDisplay) Render(pixels []Pixel) error {
    if len(pixels) != Width * Height {
        return fmt.Errorf("invalid frame size: %d", len(pixels))
    }

    log.Printf("Virtual display: rendering %d pixels", len(pixels))

    return nil
}

func (d *VirtualDisplay) Clear() error {
    log.Println("Virtual display: cleared")

    return nil
}
