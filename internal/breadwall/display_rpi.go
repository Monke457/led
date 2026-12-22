//go:build rpi

package breadwall

import "github.com/Monke457/led/internal/display"

func createDisplay(v *display.VirtualDisplay) (display.Display, func(), error) {
	l, err := display.NewLocalDisplay()
	if err != nil {
		return nil, nil, err
	}

	m := display.NewMultiDisplay(v, l)

	return m, l.Close, nil
}
