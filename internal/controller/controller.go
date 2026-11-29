package controller

import (
	"context"
	"log"
	"sync"
	"time"

	"github.com/Monke457/led/internal/display"
	"github.com/Monke457/led/internal/modes"
)

type Controller struct {
    mu      sync.Mutex
    display display.Display
    powered bool
    mode string
}

func New(d display.Display) *Controller {
    return &Controller{
        display: d,
        powered: false,
		mode: "life",
    }
}

func (c *Controller) IsPowered() bool {
    c.mu.Lock()
    defer c.mu.Unlock()

    return c.powered
}

func (c *Controller) GetState() (bool, string) {
	c.mu.Lock()
    defer c.mu.Unlock()

	return c.powered, c.mode
}

func (c *Controller) SetPower(on bool) error {
    c.mu.Lock()
    defer c.mu.Unlock()

    c.powered = on
    return nil
}

func (c *Controller) GetMode() string {
    c.mu.Lock()
    defer c.mu.Unlock()

    return c.mode
}

func (c *Controller) SetMode(mode string) error {
    c.mu.Lock()
    defer c.mu.Unlock()

    if c.mode == mode {
        return nil
    }

    c.mode = mode
    return nil
}

func (c *Controller) Run(ctx context.Context) {
	ticker := time.NewTicker(100 * time.Millisecond)
	defer ticker.Stop()

	wasPowered := false

	if err := c.display.Clear(); err != nil {
		log.Printf("Failed to clear display: %v", err)
		wasPowered = true
	}

    defer func() {
		if err := c.display.Clear(); err != nil {
			log.Printf("Failed to clear display: %v", err)
		}
    }()

	life := modes.NewLife()
	phase := 0

	for {
		select {
		case <-ctx.Done():
			return

		case <-ticker.C:
			isPowered, mode := c.GetState()
			if isPowered {
				var pixels []display.Pixel 
				
				switch mode {
				case "life": 
					pixels = life.Frame()
					life.Step()

				case "rainbow":
					pixels = modes.RainbowFrame(phase)

				case "talsee":
					pixels = modes.TalseeFrame(phase)

				case "test": 
					pixels = make([]display.Pixel, display.Width * display.Height)
					for i := 0; i < display.Width; i++ {
						pixels[i*display.Width+i] = display.Pixel{
							R: uint8(255 - i*8),
							G: uint8(i*8),
						}

						pixels[i*display.Width+(display.Width-1-i)] = display.Pixel{
							G: uint8(255 - i*8),
							B: uint8(i*8),
						}
					}

				case "talsee-icon":
    				pixels = modes.TalseeIconFrame(phase)

				default:
    				pixels = make([]display.Pixel, display.Width*display.Height)
				}

				phase = (phase + 1) % 128

				if err := c.display.Render(pixels); err != nil {
					log.Printf("Failed to render frame: %v", err)
				}

			} else if wasPowered {
				if err := c.display.Clear(); err != nil {
					log.Printf("Failed to clear display: %v", err)
					continue
				}
			}
			wasPowered = isPowered
		}
	}
}

