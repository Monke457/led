//go:build rpi

package main

import "github.com/Monke457/led/internal/display"

func createDisplay(v *display.VirtualDisplay) (display.Display, func(), error) {
	l, err := NewLocalDisplay()
	if err != nil {
		return nil, nil, err
	}

	m := NewMultiDisplay(v, l)

	return m, l.Close, nil
}
