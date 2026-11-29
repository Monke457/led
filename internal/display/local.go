//go:build rpi

package display

import (
    "fmt"

    "github.com/rpi-ws281x/rpi-ws281x-go"
)

// Conservative brightness cap for the 5V/5A PSU.
const maxBrightness = 4

type LocalDisplay struct {
    dev *ws2811.WS2811
}

var _ Display = (*LocalDisplay)(nil)

func NewLocalDisplay() (*LocalDisplay, error) {
	cOpt := ws2811.ChannelOption{
		GpioPin:    10,
		Invert:     false,
		LedCount:   Width * Height,
		Brightness: baseBrightness,
		StripeType: ws2811.WS2811StripRGB,
	}

	opt := ws2811.Option{
		Frequency: 800000,
		Channels:  []ws2811.ChannelOption{cOpt},
	}

	dev, err := ws2811.MakeWS2811(&opt)
	if err != nil {
		return nil, err
	}

	err = dev.Init()
	if err != nil {
		return nil, err
	}

	return &LocalDisplay { dev: dev }, nil
}

func (d *LocalDisplay) Close() {
	d.dev.Fini()
}

func (d *LocalDisplay) Render(pixels []Pixel) error {
    if len(pixels) != Width * Height {
        return fmt.Errorf("invalid frame size: %d", len(pixels))
    }

	d.dev.SetBrightness(0, brightnessForFrame(pixels))

	buff := d.dev.Leds(0)
	for i, pixel := range pixels {
		x := i % Width
		y := i / Width

		buff[physicalIndex(x, y)] = encodePixel(pixel)
	}

	return d.dev.Render()
}

func encodePixel(p Pixel) uint32 {
	return (uint32(p.G) << 16) | (uint32(p.R) << 8) | uint32(p.B)
}

func (d *LocalDisplay) Clear() error {
	clear(d.dev.Leds(0))
	return d.dev.Render()
}
