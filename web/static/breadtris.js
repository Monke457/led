const protocol = window.location.protocol === "https:"
    ? "wss:"
    : "ws:";

const status = document.getElementById("breadtris-status");

let socket = null;

function connect() {
    if (document.hidden) return;

    if (socket &&
        (socket.readyState === WebSocket.OPEN ||
         socket.readyState === WebSocket.CONNECTING)) {
        return;
    }

    status.textContent = "Connecting...";

    const ws = new WebSocket(
        `${protocol}//${window.location.host}/breadtris/ws`
    );

    socket = ws;

    ws.addEventListener("open", () => {
        if (socket !== ws) return;
        status.textContent = "Connected";
    });

    ws.addEventListener("close", () => {
        if (socket !== ws) return;

        stopGesture();
        status.textContent = "Disconnected";

        setTimeout(connect, 1000);
    });

    ws.addEventListener("error", () => {
        if (socket !== ws) return;
        status.textContent = "Connection error";
    });
}

function sendAction(action) {
	if (!socket || socket.readyState !== WebSocket.OPEN) {
   		return;
	}

    socket.send(JSON.stringify({ action }));
}

document.querySelectorAll("#breadtris-controls button")
    .forEach(button => {
        button.addEventListener("click", () => {
            sendAction(button.dataset.action);
        });
    });

const touchpad = document.getElementById("breadtris-touchpad");

const threshold = 30;
const maxDistance = 140;
const slowInterval = 220;
const fastInterval = 80;

const softDropDelay = 180;
const softDropInterval = 120;

let startX = 0;
let startY = 0;
let currentX = 0;

let activePointer = null;
let gestureAxis = null;

let repeatTimer = null;
let lastMoveAt = 0;
let lastDirection = null;

let currentY = 0;
let softDropTimer = null;
let softDropStarted = false;

function updateHorizontal() {
    const dx = currentX - startX;
    const distance = Math.abs(dx);

    // Neutral zone
    if (distance < threshold) {
        lastDirection = null;
        return;
    }

    const direction = dx > 0 ? "right" : "left";

    // Calculate movement speed based on distance
    const speed = Math.min(
        (distance - threshold) / (maxDistance - threshold),
        1
    );

    const interval =
        slowInterval - speed * (slowInterval - fastInterval);

    const now = performance.now();

    if (direction !== lastDirection ||
        now - lastMoveAt >= interval) {

        sendAction(direction);

        lastMoveAt = now;
        lastDirection = direction;
    }
}

function stopGesture() {
    clearInterval(repeatTimer);
    clearTimeout(softDropTimer);

    repeatTimer = null;
    softDropTimer = null;

    activePointer = null;
    gestureAxis = null;

    lastDirection = null;
    lastMoveAt = 0;

    softDropStarted = false;
}

function updateSoftDrop() {
    if (currentY - startY >= threshold) {
        sendAction("down");
    }
}

function startSoftDrop() {
    softDropStarted = true;

    updateSoftDrop();

    repeatTimer = setInterval(
        updateSoftDrop,
        softDropInterval
    );
}

touchpad.addEventListener("pointerdown", event => {
    if (activePointer !== null) return;

    activePointer = event.pointerId;

    startX = event.clientX;
    startY = event.clientY;
    currentX = startX;
	currentY = startY;

    touchpad.setPointerCapture(event.pointerId);
});

touchpad.addEventListener("pointermove", event => {
    if (event.pointerId !== activePointer) return;

	currentX = event.clientX;
	currentY = event.clientY;

	const dx = currentX - startX;
	const dy = currentY - startY;

    // Determine the gesture direction once
    if (gestureAxis === null) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) {
            return;
        }

        if (Math.abs(dx) > Math.abs(dy)) {
            gestureAxis = "horizontal";

            updateHorizontal();

            repeatTimer = setInterval(updateHorizontal, 16);
		} else if (dy > 0) {
			gestureAxis = "down";

			softDropTimer = setTimeout(
				startSoftDrop,
				softDropDelay
			);
		} else {
			gestureAxis = "vertical";

			sendAction("rotate");
		}
        return;
    }

    if (gestureAxis === "horizontal") {
        updateHorizontal();
    }
});

touchpad.addEventListener("pointerup", event => {
    if (event.pointerId !== activePointer) return;

    if (gestureAxis === "down" &&
        !softDropStarted &&
        event.clientY - startY >= threshold) {

        sendAction("hard_drop");
    }

    stopGesture();
});

touchpad.addEventListener("pointercancel", event => {
    if (event.pointerId === activePointer) {
        stopGesture();
    }
});

touchpad.addEventListener("lostpointercapture", event => {
    if (event.pointerId === activePointer) {
        stopGesture();
    }
});

window.addEventListener("blur", stopGesture);

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        stopGesture();

        const previousSocket = socket;
        socket = null;
        previousSocket?.close();
    } else {
        connect();
    }
});

connect();
