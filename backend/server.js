import express from "express";
import cors from "cors";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { initDatabase } from "./db/database.js";
import workersRouter  from "./routes/workers.js";
import policiesRouter from "./routes/policies.js";
import eventsRouter   from "./routes/events.js";
import claimsRouter   from "./routes/claims.js";
import { startEventSimulator, stopEventSimulator, isSimulationRunning } from "./services/eventSimulator.js";
import { getZoneRiskScores } from "./services/pricingEngine.js";
import { getDb } from "./db/database.js";

const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

const allowedOrigins = ["http://localhost:5173", "http://localhost:3000"];
if (process.env.FRONTEND_URL) allowedOrigins.push(process.env.FRONTEND_URL);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// ── WebSocket broadcast ──────────────────────────────────────
function broadcast(data) {
  const message = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(message);
  });
}

wss.on("connection", (ws) => {
  console.log("🔌 Client connected via WebSocket");

  // Send initial state
  ws.send(JSON.stringify({
    type: "CONNECTED",
    simulationRunning: isSimulationRunning(),
    message: "Connected to VayuShield Live Engine"
  }));

  ws.on("message", (raw) => {
    try {
      const { type } = JSON.parse(raw.toString());
      if (type === "START_SIMULATION") startEventSimulator(broadcast);
      if (type === "STOP_SIMULATION")  stopEventSimulator();
    } catch (e) {
      console.error("WS message parse error:", e.message);
    }
  });

  ws.on("close", () => console.log("🔌 Client disconnected"));
});

// ── REST Routes ──────────────────────────────────────────────
app.use("/api/workers",  workersRouter);
app.use("/api/policies", policiesRouter);
app.use("/api/events",   eventsRouter);
app.use("/api/claims",   claimsRouter);

// Analytics endpoint
app.get("/api/analytics", (req, res) => {
  const db = getDb();
  if (!db) return res.status(500).json({ error: "DB unavailable" });

  const weekly = db.prepare(`
    SELECT 
      'Week ' || strftime('%W', detected_at) as week,
      SUM(CASE WHEN status='paid' THEN claim_amount ELSE 0 END) as claims
    FROM claims
    GROUP BY week
    ORDER BY week
    LIMIT 6
  `).all();

  const riskDist = db.prepare(`
    SELECT risk_profile as name, COUNT(*) as value
    FROM workers GROUP BY risk_profile
  `).all();

  const zoneRisk = getZoneRiskScores();

  res.json({ weekly, riskDistribution: riskDist, zoneRisk });
});

// Simulation control
app.post("/api/simulation/start", (req, res) => {
  startEventSimulator(broadcast);
  res.json({ status: "started" });
});

app.post("/api/simulation/stop", (req, res) => {
  stopEventSimulator();
  res.json({ status: "stopped" });
});

app.get("/api/simulation/status", (req, res) => {
  res.json({ running: isSimulationRunning() });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), service: "VayuShield API v2.0" });
});

// ── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
initDatabase();
httpServer.listen(PORT, () => {
  console.log(`\n🛡️  VayuShield Backend v2.0`);
  console.log(`📡 REST API  → http://localhost:${PORT}/api`);
  console.log(`🔌 WebSocket → ws://localhost:${PORT}`);
  console.log(`💾 Database  → SQLite (persistent)\n`);
});
