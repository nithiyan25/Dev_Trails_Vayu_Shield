import { Router } from "express";
import { getDb } from "../db/database.js";
import { getZoneRiskScores } from "../services/pricingEngine.js";

const router = Router();

router.get("/", (req, res) => {
  const db = getDb();
  const { zone, type, limit = 50 } = req.query;
  let query = "SELECT * FROM events WHERE 1=1";
  const params = [];
  if (zone) { query += " AND zone = ?"; params.push(zone); }
  if (type) { query += " AND event_type = ?"; params.push(type); }
  query += " ORDER BY detected_at DESC LIMIT ?";
  params.push(parseInt(limit));
  const events = db.prepare(query).all(...params);
  res.json(events.map(normalizeEvent));
});

router.get("/zone-risk", (req, res) => {
  res.json(getZoneRiskScores());
});

router.get("/stats", (req, res) => {
  const db = getDb();
  const total       = db.prepare("SELECT COUNT(*) as cnt FROM events").get().cnt;
  const critical    = db.prepare("SELECT COUNT(*) as cnt FROM events WHERE severity >= 8").get().cnt;
  const affectedSum = db.prepare("SELECT SUM(affected_workers) as s FROM events").get().s || 0;
  const claimsSum   = db.prepare("SELECT SUM(triggered_claims) as s FROM events").get().s || 0;
  const byType      = db.prepare("SELECT event_type, COUNT(*) as cnt FROM events GROUP BY event_type").all();
  res.json({ total, critical, affectedWorkers: affectedSum, triggeredClaims: claimsSum, byType });
});

router.post("/", (req, res) => {
  const db = getDb();
  const { eventType, zone, latitude, longitude, severity, description } = req.body;
  if (!eventType || !zone || severity == null) {
    return res.status(400).json({ error: "eventType, zone, and severity are required" });
  }
  const count = db.prepare("SELECT COUNT(*) as cnt FROM events").get().cnt;
  const id = `E${String(count + 1).padStart(3, "0")}`;
  const detectedAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO events (id, event_type, zone, latitude, longitude, severity, detected_at, affected_workers, triggered_claims, description, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'manual')
  `).run(id, eventType, zone, latitude || 0, longitude || 0, severity, detectedAt, description || "Manually reported event");

  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
  res.status(201).json(normalizeEvent(event));
});

function normalizeEvent(e) {
  return {
    id: e.id,
    eventType: e.event_type,
    zone: e.zone,
    latitude: e.latitude,
    longitude: e.longitude,
    severity: e.severity,
    detectedAt: e.detected_at,
    affectedWorkers: e.affected_workers,
    triggeredClaims: e.triggered_claims,
    description: e.description,
    source: e.source,
  };
}

export default router;
