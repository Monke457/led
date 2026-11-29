package display

var bayer = [4][4]int{
    {0, 8, 2, 10},
    {12, 4, 14, 6},
    {3, 11, 1, 9},
    {15, 7, 13, 5},
}

func ditherChannel(value uint8, brightness, threshold int) uint8 {
    scaled := int(value) * brightness

    level := scaled / 255
    remainder := scaled % 255

    if remainder*32 > (2*threshold+1)*255 {
        level++
    }

    // Compensate for the driver's subsequent brightness scaling.
    return uint8((level*256 + brightness) / (brightness + 1))
}

func ditherPixel(p Pixel, x, y, brightness int) Pixel {
    threshold := bayer[y%4][x%4]

    return Pixel{
        R: ditherChannel(p.R, brightness, threshold),
        G: ditherChannel(p.G, brightness, threshold),
        B: ditherChannel(p.B, brightness, threshold),
    }
}
