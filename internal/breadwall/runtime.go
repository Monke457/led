// Package breadwall owns the display and controller lifecycle, independently of
// the other applications hosted by Breadlab.
package breadwall

import (
	"context"

	"github.com/Monke457/led/internal/controller"
	"github.com/Monke457/led/internal/display"
)

type Runtime struct {
	Controller *controller.Controller
	virtual    *display.VirtualDisplay
	cleanup    func()
}

func Open() (*Runtime, error) {
	v := &display.VirtualDisplay{}
	d, cleanup, err := createDisplay(v)
	if err != nil {
		return nil, err
	}
	return &Runtime{Controller: controller.New(d), virtual: v, cleanup: cleanup}, nil
}

func (r *Runtime) Run(ctx context.Context) { r.Controller.Run(ctx) }
func (r *Runtime) Snapshot() [display.Width * display.Height]display.Pixel {
	return r.virtual.Snapshot()
}

// Close releases the physical display, after Run has returned.
func (r *Runtime) Close() { r.cleanup() }
