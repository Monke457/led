const canvas = document.getElementById("led-preview");
const ctx = canvas.getContext("2d");

const width = 32;
const height = 32;
const pixelSize = 10;

async function getFrame() {
    const response = await fetch("/frame");

	if (!response.ok) {
    	throw new Error(`Failed to fetch frame: ${response.status}`);
	}

    const pixels = await response.json();
    return pixels;
}

function drawFrame(pixels) {
	for (let i = 0; i < pixels.length; i++)
	{
		const x = i % width;
		const y = Math.floor(i / width);

		
		ctx.fillStyle = `rgb(${pixels[i].R}, ${pixels[i].G}, ${pixels[i].B})`;
		ctx.fillRect(x * pixelSize, y * pixelSize, 8, 8);
	}
}

async function updatePreview() {
	try {
		const pixels = await getFrame();
		drawFrame(pixels);
	} catch (err) {
        console.error("Failed to render virtual display:", err);
	} finally {
		setTimeout(updatePreview, 100);
	}
}

updatePreview();
