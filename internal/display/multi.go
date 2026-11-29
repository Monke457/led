package display

import (
	"errors"
)

type MultiDisplay struct {
    displays []Display
}

// Anti-monkey-business check
var _ Display = (*MultiDisplay)(nil)

func NewMultiDisplay(displays ...Display) *MultiDisplay {
	return &MultiDisplay{ displays: displays }
}

func (d *MultiDisplay) Render(pixels []Pixel) error {
	var combinedError error

	for i := range d.displays {
		if err := d.displays[i].Render(pixels); err != nil {
			combinedError = errors.Join(combinedError, err)
		}
	}

	return combinedError
}

func (d *MultiDisplay) Clear() error {
	var combinedError error

	for i := range d.displays {
		if err := d.displays[i].Clear(); err != nil {
			combinedError = errors.Join(combinedError, err)
		}
	}

	return combinedError
}
