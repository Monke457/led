package controller

import (
	"context"
	"log"
	"sync"
	"time"

	"github.com/Monke457/led/internal/display"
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


	for {
		select {
		case <-ctx.Done():
			return

		case <-ticker.C:
			isPowered, _ := c.GetState()
			if isPowered {
				pixels := make([]display.Pixel,
					display.Width * display.Height)

				pixels[0] = display.Pixel{R: 255}
				pixels[display.Width-1] = display.Pixel{G: 255}
				pixels[(display.Height-1)*display.Width] = display.Pixel{B: 255}
				pixels[len(pixels)-1] = display.Pixel{R: 255, G: 255}
				pixels[12*display.Width+12] = display.Pixel{G: 255}
				pixels[20*display.Width+20] = display.Pixel{G: 255}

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

