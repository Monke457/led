package controller

import (
	"context"
	"log"
	"slices"
	"sync"
	"time"

	"github.com/Monke457/led/internal/breadtris"
	"github.com/Monke457/led/internal/display"
	"github.com/Monke457/led/internal/modes"
)

type Controller struct {
    mu      sync.Mutex
    display display.Display
    powered bool
    mode string
	breadtrisInputs chan breadtris.Action
}

func New(d display.Display) *Controller {
    return &Controller{
        display: d,
        powered: false,
		mode: "life",
		breadtrisInputs: make(chan breadtris.Action, 32),
    }
}

func (c *Controller) SendBreadtrisInput(action breadtris.Action) bool {
    select {
    case c.breadtrisInputs <- action:
        return true
    default:
        return false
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
	ticker := time.NewTicker(40 * time.Millisecond)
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
	piece, err := breadtris.NewPiece(breadtris.T)
	if err != nil {
		log.Printf("Unable to create breadtris piece: %v", err)
	}
	phase := 0

	var lastBreadtrisFrame []display.Pixel

	for {
		select {
		case <-ctx.Done():
			return

		case <-ticker.C:
			isPowered, mode := c.GetState()

			if !isPowered || mode != "breadtris" {
				lastBreadtrisFrame = nil
			}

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

				case "breadtris":
					if piece != nil {
						pixels = modes.BreadtrisFrame(piece)
					} else {
						pixels = make([]display.Pixel, display.Width * display.Height)
					}

				default:
    				pixels = make([]display.Pixel, display.Width*display.Height)
				}

				phase = (phase + 1) % 128

				if mode != "breadtris" || !slices.Equal(pixels, lastBreadtrisFrame) {
					start := time.Now()
					err := c.display.Render(pixels)
					elapsed := time.Since(start)

					log.Printf("Render duration: %v", elapsed)

					if err != nil {
						log.Printf("Failed to render frame: %v", err)
					} else if mode == "breadtris" {
						lastBreadtrisFrame = slices.Clone(pixels)
					}				
				}
			} else if wasPowered {
				if err := c.display.Clear(); err != nil {
					log.Printf("Failed to clear display: %v", err)
					continue
				}
			}
			wasPowered = isPowered

		case action := <-c.breadtrisInputs:
			isPowered, mode := c.GetState()
			if !isPowered || mode != "breadtris" || piece == nil {
				continue
			}

			switch action {
			case breadtris.MoveLeft:
				piece.Move(breadtris.Left, display.Width, display.Height)
			case breadtris.MoveRight:
				piece.Move(breadtris.Right, display.Width, display.Height)
			case breadtris.MoveDown:
				piece.Move(breadtris.Down, display.Width, display.Height)
			case breadtris.RotatePiece:
				piece.Rotate(display.Width, display.Height)
			case breadtris.HardDrop:
    			piece.HardDrop(display.Width, display.Height)
			default:
				log.Printf("Unhandled action %v", action)
			}
		}
	}
}

