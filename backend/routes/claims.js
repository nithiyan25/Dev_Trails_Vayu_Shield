import { Router } from "express";
import { getDb } from "../db/database.js";

const router = Router();

router.get("/", (req, res) => {
  const db = getDb();
  const { status, workerId, limit = 50 } = req.query;
  let query = "SELECT * FROM claims WHERE 1=1";
  const params = [];
  if (status)   { query += " AND status = ?"; params.push(status); }
  if (workerId) { query += " AND worker_id = ?"; params.push(workerId); }
  query += " ORDER BY detected_at DESC LIMIT ?";
  params.push(parseInt(limit));
  const claims = db.prepare(query).all(...params);
  res.json(claims.map(normalizeClaim));
});

router.get("/stats", (req, res) => {
  const db = getDb();
  const paid     = db.prepare("SELECT COUNT(*) as cnt, COALESCE(SUM(claim_amount),0) as total FROM claims WHERE status='paid'").get();
  const approved = db.prepare("SELECT COUNT(*) as cnt, COALESCE(SUM(claim_amount),0) as total FROM claims WHERE status='approved'").get();
  const pending  = db.prepare("SELECT COUNT(*) as cnt FROM claims WHERE status='pending'").get();
  const rejected = db.prepare("SELECT COUNT(*) as cnt FROM claims WHERE status='rejected'").get();
  const fraud    = db.prepare("SELECT COUNT(*) as cnt FROM claims WHERE fraud_score > 60 OR gps_anomaly = 1").get();
  res.json({
    paid:           paid.cnt,
    totalPaid:      paid.total,
    approved:       approved.cnt,
    totalApproved:  approved.total,
    pending:        pending.cnt,
    rejected:       rejected.cnt,
    fraudAlerts:    fraud.cnt,
  });
});

router.patch("/:id/status", (req, res) => {
  const db = getDb();
  const { status } = req.body;
  const valid = ["approved", "rejected", "paid", "pending"];
  if (!valid.includes(status)) return res.status(400).json({ error: "Invalid status" });

  const now = new Date().toISOString();
  const updates = { processedAt: now };
  if (status === "paid") updates.paidAt = now;

  db.prepare(`
    UPDATE claims SET status = ?, processed_at = ?, paid_at = ? WHERE id = ?
  `).run(status, updates.processedAt, updates.paidAt || null, req.params.id);

  const claim = db.prepare("SELECT * FROM claims WHERE id = ?").get(req.params.id);
  if (!claim) return res.status(404).json({ error: "Claim not found" });
  res.json(normalizeClaim(claim));
});

function normalizeClaim(c) {
  let fraudReasons = [];
  try { fraudReasons = JSON.parse(c.fraud_reasons || "[]"); } catch {}
  return {
    id: c.id,
    policyId: c.policy_id,
    workerId: c.worker_id,
    workerName: c.worker_name,
    eventId: c.event_id,
    eventType: c.event_type,
    claimAmount: c.claim_amount,
    status: c.status,
    detectedAt: c.detected_at,
    processedAt: c.processed_at,
    paidAt: c.paid_at,
    fraudScore: c.fraud_score,
    gpsAnomaly: Boolean(c.gps_anomaly),
    fraudReasons,
  };
}

export default router;
