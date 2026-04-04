import { getDb } from "../db/database.js";

/**
 * VayuShield Transparent Fraud Detection Engine
 * Each factor is weighted and explained — no black box.
 */

const WEIGHTS = {
  GPS_VELOCITY_ANOMALY: 40,     // GPS jump impossible by physics
  ZONE_MISMATCH: 20,            // Claim zone vs policy zone
  CLAIM_FREQUENCY: 15,          // Too many claims in short window
  EVENT_DISTANCE: 15,           // Worker too far from event epicenter
  NEW_ACCOUNT: 5,               // Account < 30 days old
  PRIOR_REJECTIONS: 5,          // Previous rejected claims
};

export function calculateFraudScore(workerId, eventId, policyId) {
  const db = getDb();
  const reasons = [];
  let totalScore = 0;

  const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(workerId);
  const event  = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
  const policy = db.prepare("SELECT * FROM policies WHERE id = ?").get(policyId);

  if (!worker || !event || !policy) {
    return { score: 50, reasons: ["Insufficient data for analysis"], gpsAnomaly: false };
  }

  // Factor 1: GPS velocity anomaly
  // Simulate: if worker zone doesn't match event zone exactly, check distance
  const distance = haversineDistance(worker.latitude, worker.longitude, event.latitude, event.longitude);
  const gpsAnomaly = distance > 50; // More than 50km = suspicious
  if (gpsAnomaly) {
    reasons.push(`GPS velocity anomaly: worker is ${Math.round(distance)}km from event epicenter`);
    totalScore += WEIGHTS.GPS_VELOCITY_ANOMALY;
  }

  // Factor 2: Zone mismatch
  if (policy.zone !== event.zone) {
    reasons.push(`Zone mismatch: policy covers "${policy.zone}" but event is in "${event.zone}"`);
    totalScore += WEIGHTS.ZONE_MISMATCH;
  }

  // Factor 3: Claim frequency (last 28 days)
  const recentClaims = db.prepare(`
    SELECT COUNT(*) as cnt FROM claims 
    WHERE worker_id = ? AND detected_at > datetime('now', '-28 days')
  `).get(workerId);
  if (recentClaims.cnt >= 3) {
    reasons.push(`High claim frequency: ${recentClaims.cnt} claims in the last 28 days`);
    totalScore += WEIGHTS.CLAIM_FREQUENCY;
  }

  // Factor 4: New account
  const joinedDaysAgo = Math.floor(
    (Date.now() - new Date(worker.joined_date).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (joinedDaysAgo < 30) {
    reasons.push(`New account: registered only ${joinedDaysAgo} days ago`);
    totalScore += WEIGHTS.NEW_ACCOUNT;
  }

  // Factor 5: Prior rejections
  const rejections = db.prepare(
    "SELECT COUNT(*) as cnt FROM claims WHERE worker_id = ? AND status = 'rejected'"
  ).get(workerId);
  if (rejections.cnt > 0) {
    reasons.push(`${rejections.cnt} prior rejected claim(s) on record`);
    totalScore += WEIGHTS.PRIOR_REJECTIONS;
  }

  // Cap at 100
  const finalScore = Math.min(totalScore, 100);

  return {
    score: finalScore,
    reasons,
    gpsAnomaly,
    breakdown: {
      gpsVelocityAnomaly:  gpsAnomaly ? WEIGHTS.GPS_VELOCITY_ANOMALY : 0,
      zoneMismatch:        policy.zone !== event.zone ? WEIGHTS.ZONE_MISMATCH : 0,
      claimFrequency:      recentClaims.cnt >= 3 ? WEIGHTS.CLAIM_FREQUENCY : 0,
      newAccount:          joinedDaysAgo < 30 ? WEIGHTS.NEW_ACCOUNT : 0,
      priorRejections:     rejections.cnt > 0 ? WEIGHTS.PRIOR_REJECTIONS : 0,
    }
  };
}

/**
 * Determine auto-action based on fraud score
 */
export function determineClaimAction(fraudScore, gpsAnomaly) {
  if (fraudScore >= 70 || (gpsAnomaly && fraudScore >= 50)) {
    return "auto_reject";
  }
  if (fraudScore >= 40) {
    return "manual_review";
  }
  return "auto_approve";
}

/**
 * Haversine distance in km
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function deg2rad(deg) { return deg * (Math.PI / 180); }
