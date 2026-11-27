package controller

import (
    "sync"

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

func (c *Controller) SetPower(on bool) error {
    c.mu.Lock()
    defer c.mu.Unlock()

    if c.powered == on {
        return nil
    }

    if on {
        pixels := make([]display.Pixel,
            display.Width * display.Height)

        pixels[0] = display.Pixel{G: 10}

        if err := c.display.Render(pixels); err != nil {
            return err
        }
    } else {
        if err := c.display.Clear(); err != nil {
            return err
        }
    }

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
