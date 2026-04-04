import { getDb } from "../db/database.js";

/**
 * VayuShield Dynamic Pricing Engine
 * Premiums are calculated fresh each week based on zone risk, worker history,
 * and seasonal factors. Not a static lookup table.
 */

// Base weekly premium by zone (INR)
const ZONE_BASE_PREMIUM = {
  "North Delhi - Rohini":       110,
  "South Delhi - Saket":        95,
  "East Delhi - Laxmi Nagar":   105,
  "Mumbai - Andheri":           160,
  "Mumbai - Bandra":            150,
  "Bangalore - Koramangala":    90,
  "Chennai - T. Nagar":         100,
  "Hyderabad - HITECH City":    95,
};

// Coverage multiplier by risk profile
const RISK_COVERAGE_MULTIPLIER = {
  low:    1.0,
  medium: 1.2,
  high:   1.5,
};

export function calculatePremium(workerId, zone) {
  const db = getDb();
  const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(workerId);
  if (!worker) return null;

  const basePremium = ZONE_BASE_PREMIUM[zone] || 100;
  const factors = [];

  // Factor 1: Zone risk score (based on recent events in the zone)
  const recentZoneEvents = db.prepare(`
    SELECT COUNT(*) as cnt, AVG(severity) as avg_sev 
    FROM events 
    WHERE zone = ? AND detected_at > datetime('now', '-30 days')
  `).get(zone);
  const zoneRiskMultiplier = 1 + (recentZoneEvents.cnt * 0.05) + ((recentZoneEvents.avg_sev || 0) * 0.01);
  factors.push({ name: "Zone Event History", multiplier: zoneRiskMultiplier, value: `${recentZoneEvents.cnt} events in 30 days` });

  // Factor 2: Worker claim history
  const workerClaimsRatio = Math.min(worker.total_claims / 10, 0.3);
  const claimHistoryMultiplier = 1 + workerClaimsRatio;
  factors.push({ name: "Worker Claim History", multiplier: claimHistoryMultiplier, value: `${worker.total_claims} lifetime claims` });

  // Factor 3: Risk profile
  const riskMultiplier = worker.risk_profile === "high" ? 1.4 : worker.risk_profile === "medium" ? 1.15 : 1.0;
  factors.push({ name: "Risk Profile", multiplier: riskMultiplier, value: `${worker.risk_profile} risk` });

  // Factor 4: Seasonal (April = pre-monsoon, May-Sep = monsoon = higher risk)
  const month = new Date().getMonth() + 1;
  const seasonalMultiplier = (month >= 6 && month <= 9) ? 1.2 : (month >= 4 && month <= 5) ? 1.1 : 1.0;
  const seasonLabel = (month >= 6 && month <= 9) ? "Monsoon season" : (month >= 4 && month <= 5) ? "Pre-monsoon" : "Off-season";
  factors.push({ name: "Seasonal Risk", multiplier: seasonalMultiplier, value: seasonLabel });

  const finalMultiplier = zoneRiskMultiplier * claimHistoryMultiplier * riskMultiplier * seasonalMultiplier;
  const finalPremium = Math.round(basePremium * finalMultiplier);
  const coverageAmount = Math.round(finalPremium * RISK_COVERAGE_MULTIPLIER[worker.risk_profile] * 30);

  return {
    basePremium,
    finalPremium,
    coverageAmount,
    finalMultiplier: parseFloat(finalMultiplier.toFixed(2)),
    factors,
    zone,
    riskProfile: worker.risk_profile,
  };
}

export function getZoneRiskScores() {
  const db = getDb();
  const scores = [];

  for (const [zone, base] of Object.entries(ZONE_BASE_PREMIUM)) {
    const events = db.prepare(`
      SELECT COUNT(*) as cnt, AVG(severity) as avg_sev, MAX(severity) as max_sev
      FROM events WHERE zone = ?
    `).get(zone);
    
    const riskScore = Math.min(
      Math.round((events.cnt * 10) + ((events.avg_sev || 0) * 5)),
      100
    );

    scores.push({
      zone,
      riskScore,
      totalEvents: events.cnt,
      avgSeverity: parseFloat((events.avg_sev || 0).toFixed(1)),
      maxSeverity: events.max_sev || 0,
      basePremium: base,
    });
  }

  return scores.sort((a, b) => b.riskScore - a.riskScore);
}
