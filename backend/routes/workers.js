import { Router } from "express";
import { getDb } from "../db/database.js";
import { calculatePremium } from "../services/pricingEngine.js";

const router = Router();

// GET all workers
router.get("/", (req, res) => {
  const db = getDb();
  const workers = db.prepare("SELECT * FROM workers ORDER BY joined_date DESC").all();
  res.json(workers.map(normalizeWorker));
});

// GET single worker
router.get("/:id", (req, res) => {
  const db = getDb();
  const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(req.params.id);
  if (!worker) return res.status(404).json({ error: "Worker not found" });
  res.json(normalizeWorker(worker));
});

// POST create worker
router.post("/", (req, res) => {
  const db = getDb();
  const { name, phone, zone, latitude, longitude, riskProfile } = req.body;

  if (!name || !phone || !zone) {
    return res.status(400).json({ error: "name, phone, and zone are required" });
  }

  const count = db.prepare("SELECT COUNT(*) as cnt FROM workers").get().cnt;
  const id = `W${String(count + 1).padStart(3, "0")}`;
  const joinedDate = new Date().toISOString().split("T")[0];

  db.prepare(`
    INSERT INTO workers (id, name, phone, zone, latitude, longitude, risk_profile, active_policies, total_claims, joined_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
  `).run(id, name, phone, zone, latitude || 0, longitude || 0, riskProfile || "medium", joinedDate);

  const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(id);
  res.status(201).json(normalizeWorker(worker));
});

// GET pricing for a worker
router.get("/:id/pricing", (req, res) => {
  const db = getDb();
  const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(req.params.id);
  if (!worker) return res.status(404).json({ error: "Worker not found" });
  const pricing = calculatePremium(req.params.id, worker.zone);
  res.json(pricing);
});

function normalizeWorker(w) {
  return {
    id: w.id,
    name: w.name,
    phone: w.phone,
    zone: w.zone,
    latitude: w.latitude,
    longitude: w.longitude,
    riskProfile: w.risk_profile,
    activePolicies: w.active_policies,
    totalClaims: w.total_claims,
    joinedDate: w.joined_date,
  };
}

export default router;
