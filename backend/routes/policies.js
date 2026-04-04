import { Router } from "express";
import { getDb } from "../db/database.js";
import { calculatePremium } from "../services/pricingEngine.js";

const router = Router();

router.get("/", (req, res) => {
  const db = getDb();
  const { status, workerId } = req.query;
  let query = "SELECT * FROM policies WHERE 1=1";
  const params = [];
  if (status) { query += " AND status = ?"; params.push(status); }
  if (workerId) { query += " AND worker_id = ?"; params.push(workerId); }
  query += " ORDER BY created_at DESC";
  const policies = db.prepare(query).all(...params);
  res.json(policies.map(normalizePolicy));
});

router.get("/summary", (req, res) => {
  const db = getDb();
  const active   = db.prepare("SELECT COUNT(*) as cnt, SUM(premium) as premiums, SUM(coverage_amount) as coverage FROM policies WHERE status='active'").get();
  const expired  = db.prepare("SELECT COUNT(*) as cnt FROM policies WHERE status='expired'").get();
  const cancelled= db.prepare("SELECT COUNT(*) as cnt FROM policies WHERE status='cancelled'").get();
  res.json({
    active:          active.cnt,
    expired:         expired.cnt,
    cancelled:       cancelled.cnt,
    totalPremiums:   active.premiums || 0,
    totalCoverage:   active.coverage || 0,
  });
});

router.post("/", (req, res) => {
  const db = getDb();
  const { workerId, weekNumber } = req.body;

  const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(workerId);
  if (!worker) return res.status(404).json({ error: "Worker not found" });

  const pricing = calculatePremium(workerId, worker.zone);
  const count = db.prepare("SELECT COUNT(*) as cnt FROM policies").get().cnt;
  const id = `P${String(count + 1).padStart(3, "0")}`;

  const today = new Date();
  const startDate = today.toISOString().split("T")[0];
  const endDate = new Date(today.getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  db.prepare(`
    INSERT INTO policies (id, worker_id, worker_name, zone, week_number, start_date, end_date, premium, coverage_amount, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `).run(id, workerId, worker.name, worker.zone, weekNumber || 11, startDate, endDate, pricing.finalPremium, pricing.coverageAmount);

  db.prepare("UPDATE workers SET active_policies = active_policies + 1 WHERE id = ?").run(workerId);

  const policy = db.prepare("SELECT * FROM policies WHERE id = ?").get(id);
  res.status(201).json(normalizePolicy(policy));
});

function normalizePolicy(p) {
  return {
    id: p.id,
    workerId: p.worker_id,
    workerName: p.worker_name,
    zone: p.zone,
    weekNumber: p.week_number,
    startDate: p.start_date,
    endDate: p.end_date,
    premium: p.premium,
    coverageAmount: p.coverage_amount,
    status: p.status,
  };
}

export default router;
