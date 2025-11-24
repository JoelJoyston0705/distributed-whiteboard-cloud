//---------------------------------------------------
// Imports
//---------------------------------------------------
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const Redis = require("ioredis");
const path = require("path");
const crypto = require("crypto");


//---------------------------------------------------
// Configuration
//---------------------------------------------------
const PORT = process.env.PORT || 3000;
const REDIS_HOST = process.env.REDIS_HOST || "redis";
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const REDIS_CHANNEL = "whiteboard-updates";
const REDIS_STATE_KEY = "whiteboard-state";

//---------------------------------------------------
// App + HTTP Server
//---------------------------------------------------
const app = express();
const server = http.createServer(app);

//---------------------------------------------------
// Socket.IO v4 Initialization (FIXED)
//---------------------------------------------------
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  transports: ["websocket", "polling"],   // Supported by your app.js
});

//---------------------------------------------------
// Serve Frontend
//---------------------------------------------------
const frontendPath = path.join(__dirname, "../frontend");
app.use(express.static(frontendPath));

//---------------------------------------------------
// In-memory strokes
//---------------------------------------------------
let strokes = [];

//---------------------------------------------------
// Redis Connections
//---------------------------------------------------
const redisPub = new Redis({ host: REDIS_HOST, port: REDIS_PORT });
const redisSub = new Redis({ host: REDIS_HOST, port: REDIS_PORT });

// Unique instance ID
const INSTANCE_ID = crypto.randomBytes(8).toString("hex");

//---------------------------------------------------
// Load initial state from Redis
//---------------------------------------------------
(async () => {
  try {
    const data = await redisPub.get(REDIS_STATE_KEY);
    if (data) {
      strokes = JSON.parse(data);
      console.log("Loaded", strokes.length, "strokes from Redis");
    } else {
      console.log("No previous strokes found — fresh start");
    }
  } catch (err) {
    console.error("Error loading Redis state:", err);
  }
})();

//---------------------------------------------------
// Redis Pub/Sub
//---------------------------------------------------
redisSub.subscribe(REDIS_CHANNEL, (err) => {
  if (err) console.error("Redis subscribe error:", err);
  else console.log("Subscribed to Redis channel:", REDIS_CHANNEL);
});

redisSub.on("message", (channel, message) => {
  if (channel !== REDIS_CHANNEL) return;

  try {
    const data = JSON.parse(message);

    if (data.instanceId === INSTANCE_ID) return;

    if (data.type === "stroke") {
      strokes.push(data.stroke);
      io.emit("stroke", data.stroke);
    }

    if (data.type === "clear") {
      strokes = [];
      io.emit("clear");
    }
  } catch (err) {
    console.error("Error processing Redis message:", err);
  }
});

//---------------------------------------------------
// Socket.IO Events
//---------------------------------------------------
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.emit("initial-state", strokes);

  // Stroke event
  socket.on("stroke", async (stroke) => {
    strokes.push(stroke);

    await redisPub.set(REDIS_STATE_KEY, JSON.stringify(strokes));

    redisPub.publish(
      REDIS_CHANNEL,
      JSON.stringify({
        instanceId: INSTANCE_ID,
        type: "stroke",
        stroke,
      })
    );

    socket.broadcast.emit("stroke", stroke);
  });

  // Clear event
  socket.on("clear", async () => {
    strokes = [];

    await redisPub.set(REDIS_STATE_KEY, JSON.stringify([]));

    redisPub.publish(
      REDIS_CHANNEL,
      JSON.stringify({
        instanceId: INSTANCE_ID,
        type: "clear",
      })
    );

    io.emit("clear");
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

//---------------------------------------------------
// Start Server
//---------------------------------------------------
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Whiteboard server running on port ${PORT}`);
  console.log(`Instance ID: ${INSTANCE_ID}`);
  console.log(`Redis: ${REDIS_HOST}:${REDIS_PORT}`);
});
