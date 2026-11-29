//go:build !rpi

package main

import "github.com/Monke457/led/internal/display"

func createDisplay(v *display.VirtualDisplay) (display.Display, func(), error) {

	return v, func() {}, nil
}
