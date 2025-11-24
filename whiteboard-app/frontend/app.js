// -------------------------
// Canvas Setup
// -------------------------
const canvas = document.getElementById("whiteboard");
const ctx = canvas.getContext("2d");

let isDrawing = false;
let currentPath = [];
let strokes = [];

// -------------------------
// Socket.IO Setup
// -------------------------
console.log("Connecting to Socket.IO...");
const socket = io({
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000
});

// -------------------------
// UI Elements
// -------------------------
const clearBtn = document.getElementById("clear-btn");
const colorPicker = document.getElementById("color");
const brushSizeSlider = document.getElementById("brush-size");
const brushSizeValue = document.getElementById("brush-size-value");

const statusIndicator = document.getElementById("status-indicator");
const statusText = document.getElementById("status-text");

// -------------------------
// Helpers
// -------------------------
function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth - 40;
    canvas.height = 600;
    redrawCanvas();
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// -------------------------
// Status UI Update
// -------------------------
function updateStatus(state, text) {
    if (!statusIndicator || !statusText) return;
    statusIndicator.className = `status-dot ${state}`;
    statusText.textContent = text;
    console.log(`Status: ${text}`);
}

// -------------------------
// Socket Events
// -------------------------
socket.on("connect", () => {
    console.log("✅ Connected:", socket.id);
    updateStatus("connected", "Connected");
});

socket.on("disconnect", () => {
    updateStatus("disconnected", "Disconnected");
});

socket.on("connect_error", (err) => {
    console.error("Connection error:", err);
    updateStatus("disconnected", "Connection Error");
});

socket.on("initial-state", (initialStrokes) => {
    console.log(`Initial strokes: ${initialStrokes.length}`);
    strokes = initialStrokes;
    redrawCanvas();
    updateStatus("connected", "Connected");
});

socket.on("stroke", (strokeData) => {
    strokes.push(strokeData);
    drawStroke(strokeData);
});

socket.on("clear", () => {
    strokes = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});

// -------------------------
// Drawing Helpers
// -------------------------
function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function getTouchPos(e) {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches[0] || e.changedTouches[0];
    return { x: t.clientX - rect.left, y: t.clientY - rect.top };
}

// -------------------------
// Drawing Events
// -------------------------
function startDrawing(e) {
    isDrawing = true;
    currentPath = [e.touches ? getTouchPos(e) : getMousePos(e)];
    e.preventDefault?.();
}

function draw(e) {
    if (!isDrawing) return;

    const pos = e.touches ? getTouchPos(e) : getMousePos(e);
    currentPath.push(pos);

    if (currentPath.length > 1) {
        const p1 = currentPath[currentPath.length - 2];
        const p2 = currentPath[currentPath.length - 1];

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = colorPicker.value;
        ctx.lineWidth = brushSizeSlider.value;
        ctx.lineCap = "round";
        ctx.stroke();
    }

    e.preventDefault?.();
}

function stopDrawing(e) {
    if (!isDrawing) return;
    isDrawing = false;

    if (currentPath.length > 1) {
        const strokeData = {
            path: currentPath,
            color: colorPicker.value,
            lineWidth: Number(brushSizeSlider.value),
            timestamp: Date.now()
        };

        strokes.push(strokeData);
        socket.emit("stroke", strokeData);
    }

    currentPath = [];
    e.preventDefault?.();
}

// -------------------------
// Render Helpers
// -------------------------
function drawStroke(stroke) {
    if (!stroke.path || stroke.path.length < 2) return;

    ctx.beginPath();
    ctx.strokeStyle = stroke.color || "#000";
    ctx.lineWidth = stroke.lineWidth || 4;
    ctx.lineCap = "round";

    ctx.moveTo(stroke.path[0].x, stroke.path[0].y);

    for (let i = 1; i < stroke.path.length; i++) {
        ctx.lineTo(stroke.path[i].x, stroke.path[i].y);
    }

    ctx.stroke();
}

function redrawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(drawStroke);
}

// -------------------------
// Mouse Events
// -------------------------
canvas.addEventListener("mousedown", startDrawing);
canvas.addEventListener("mousemove", draw);
canvas.addEventListener("mouseup", stopDrawing);
canvas.addEventListener("mouseleave", stopDrawing);

// -------------------------
// Touch Events
// -------------------------
canvas.addEventListener("touchstart", startDrawing, { passive: false });
canvas.addEventListener("touchmove", draw, { passive: false });
canvas.addEventListener("touchend", stopDrawing, { passive: false });
canvas.addEventListener("touchcancel", stopDrawing, { passive: false });

// -------------------------
// UI Controls
// -------------------------
clearBtn.addEventListener("click", () => {
    if (confirm("Clear the entire whiteboard?")) {
        strokes = [];
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        socket.emit("clear");
    }
});

brushSizeSlider.addEventListener("input", () => {
    brushSizeValue.textContent = brushSizeSlider.value;
});
