const express = require("express");
const { createClient } = require("redis");
const cors = require("cors");
const client = require("prom-client");

const app = express();
app.use(cors());
app.use(express.json());

// --- Prometheus metrics ---
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const pixelCounter = new client.Counter({
  name: "pixelwar_pixels_placed_total",
  help: "Total number of pixels placed",
  registers: [register],
});

// --- Redis ---
const redis = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});
redis.on("error", (err) => console.error("Redis error:", err));
redis.connect();

const GRID_SIZE = 50;
const GRID_KEY = "pixelwar:grid";

async function initGrid() {
  const exists = await redis.exists(GRID_KEY);
  if (!exists) {
    const grid = Array(GRID_SIZE * GRID_SIZE).fill("#FFFFFF");
    await redis.set(GRID_KEY, JSON.stringify(grid));
    console.log("Grid initialized");
  }
}
initGrid();

// GET grid
app.get("/api/grid", async (req, res) => {
  const data = await redis.get(GRID_KEY);
  res.json(JSON.parse(data));
});

// PUT pixel
app.put("/api/pixel", async (req, res) => {
  const { x, y, color } = req.body;
  if (x == null || y == null || !color) {
    return res.status(400).json({ error: "Missing x, y or color" });
  }
  const index = y * GRID_SIZE + x;
  if (index < 0 || index >= GRID_SIZE * GRID_SIZE) {
    return res.status(400).json({ error: "Out of bounds" });
  }
  const data = JSON.parse(await redis.get(GRID_KEY));
  data[index] = color;
  await redis.set(GRID_KEY, JSON.stringify(data));
  pixelCounter.inc();
  res.json({ ok: true });
});

// Prometheus endpoint
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));