package display

import (
	"fmt"
	"sync"
)

type VirtualDisplay struct {
    mu     sync.RWMutex
    pixels [Width * Height]Pixel
}

// Anti-monkey-business check: ensure VirtualDisplay satisfies
// the Display interface at compile time.
var _ Display = (*VirtualDisplay)(nil) 

//	Validate the frame size and copy the incoming pixels into the array
func (d *VirtualDisplay) Render(pixels []Pixel) error {
	d.mu.Lock()
	defer d.mu.Unlock()

    if len(pixels) != Width * Height {
        return fmt.Errorf("invalid frame size: %d", len(pixels))
    }

	copy(d.pixels[:], pixels)

    return nil
}

//	Reset the entire array to black
func (d *VirtualDisplay) Clear() error {
	d.mu.Lock()
	defer d.mu.Unlock()

	clear(d.pixels[:])

    return nil
}

// Return a copy of the current pixel array
func (d *VirtualDisplay) Snapshot() [Width * Height]Pixel {
	d.mu.RLock()
	defer d.mu.RUnlock()

	return d.pixels
}
