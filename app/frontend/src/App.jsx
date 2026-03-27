import { useState, useEffect, useRef } from "react";

const GRID_SIZE = 50;
const CELL_SIZE = 12;
const API = import.meta.env.VITE_API_URL || "";

const COLORS = [
  "#000000", "#FFFFFF", "#FF0000", "#00FF00",
  "#0000FF", "#FFFF00", "#FF6600", "#FF00FF",
  "#00FFFF", "#8B4513", "#FFC0CB", "#808080",
];

export default function App() {
  const [grid, setGrid] = useState(Array(GRID_SIZE * GRID_SIZE).fill("#FFFFFF"));
  const [selectedColor, setSelectedColor] = useState("#FF0000");
  const intervalRef = useRef(null);

  const fetchGrid = async () => {
    const res = await fetch(`${API}/api/grid`);
    const data = await res.json();
    setGrid(data);
  };

  useEffect(() => {
    fetchGrid();
    intervalRef.current = setInterval(fetchGrid, 2000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const placePixel = async (x, y) => {
    await fetch(`${API}/api/pixel`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ x, y, color: selectedColor }),
    });
    const newGrid = [...grid];
    newGrid[y * GRID_SIZE + x] = selectedColor;
    setGrid(newGrid);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: 20, background: "#1a1a2e", minHeight: "100vh" }}>
      <h1 style={{ color: "#e0e0ff", fontFamily: "monospace", fontSize: 28, marginBottom: 16 }}>
        🎨 ISIMA Pixel War 2026
      </h1>

      {/* Color picker */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", justifyContent: "center" }}>
        {COLORS.map((c) => (
          <div
            key={c}
            onClick={() => setSelectedColor(c)}
            style={{
              width: 32, height: 32,
              background: c,
              border: selectedColor === c ? "3px solid white" : "2px solid #444",
              borderRadius: 4,
              cursor: "pointer",
              boxShadow: selectedColor === c ? "0 0 8px white" : "none",
            }}
          />
        ))}
      </div>
      <p style={{ color: "#aaa", fontFamily: "monospace", marginBottom: 12 }}>
        Couleur sélectionnée : <span style={{ color: selectedColor }}>■</span> {selectedColor}
      </p>

      {/* Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
        border: "2px solid #444",
        cursor: "crosshair",
      }}>
        {grid.map((color, i) => {
          const x = i % GRID_SIZE;
          const y = Math.floor(i / GRID_SIZE);
          return (
            <div
              key={i}
              onClick={() => placePixel(x, y)}
              style={{
                width: CELL_SIZE,
                height: CELL_SIZE,
                background: color,
                boxSizing: "border-box",
                border: "0.5px solid rgba(0,0,0,0.05)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}