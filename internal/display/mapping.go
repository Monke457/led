package display

func physicalIndex(x, y int) int {
	panel := x / 8
	column := x % 8
	row := Height - 1 - y

	if row & 1 == 1 {
		column = 7 - column 
	}

	panelOffset := panel * 256
	rowOffset := row * 8
	
	return panelOffset + rowOffset + column
}
