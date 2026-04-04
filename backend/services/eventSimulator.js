import { getDb } from "../db/database.js";
import { calculateFraudScore, determineClaimAction } from "./fraudDetector.js";

let simulationInterval = null;
let broadcastFn = null;
let isRunning = false;

const EVENT_TEMPLATES = [
  { type: "extreme_weather",    severityRange: [6, 9], desc: ["Hailstorm with 70km/h winds", "Heavy rainfall alert issued by IMD", "Dense fog reducing visibility to 50m", "Thunderstorm with lightning advisory"] },
  { type: "flood",              severityRange: [7, 10], desc: ["Waterlogging reported in low-lying areas", "Storm drain overflow blocking delivery routes", "Flash flood warning in riverside zones"] },
  { type: "curfew",             severityRange: [6, 8],  desc: ["Section 144 imposed in the area", "Night movement restricted 10PM-5AM", "Political gathering causing movement restrictions"] },
  { type: "traffic_disruption", severityRange: [4, 7],  desc: ["Major accident blocking NH-48", "VIP convoy causing 2hr road closure", "Road repair blocking primary delivery corridor"] },
];

const ZONE_COORDS = {
  "North Delhi - Rohini":       { lat: 28.7491, lng: 77.1170 },
  "East Delhi - Laxmi Nagar":   { lat: 28.6341, lng: 77.2768 },
  "South Delhi - Saket":        { lat: 28.5244, lng: 77.2066 },
  "Mumbai - Andheri":           { lat: 19.1136, lng: 72.8697 },
  "Mumbai - Bandra":            { lat: 19.0596, lng: 72.8295 },
  "Bangalore - Koramangala":    { lat: 12.9352, lng: 77.6245 },
};

export function startEventSimulator(broadcast) {
  if (isRunning) return;
  broadcastFn = broadcast;
  isRunning = true;

  broadcast({ type: "SIMULATION_STARTED", message: "Live simulation engine activated. Monitoring all zones..." });

  // First event fires in 3s, then every 15s
  setTimeout(fireSimulatedEvent, 3000);
  simulationInterval = setInterval(fireSimulatedEvent, 15000);
  console.log("🚀 Event simulator started");
}

export function stopEventSimulator() {
  if (!isRunning) return;
  clearInterval(simulationInterval);
  simulationInterval = null;
  isRunning = false;
  if (broadcastFn) {
    broadcastFn({ type: "SIMULATION_STOPPED", message: "Simulation paused." });
  }
  console.log("⏹️ Event simulator stopped");
}

export function isSimulationRunning() {
  return isRunning;
}

async function fireSimulatedEvent() {
  const db = getDb();

  // Pick random zone and event type
  const zones = Object.keys(ZONE_COORDS);
  const zone = zones[Math.floor(Math.random() * zones.length)];
  const template = EVENT_TEMPLATES[Math.floor(Math.random() * EVENT_TEMPLATES.length)];
  const severity = Math.floor(
    template.severityRange[0] + Math.random() * (template.severityRange[1] - template.severityRange[0] + 1)
  );
  const desc = template.desc[Math.floor(Math.random() * template.desc.length)];
  const coords = ZONE_COORDS[zone];
  const now = new Date().toISOString();

  // Create event
  const eventId = `SIM-${Date.now()}`;
  db.prepare(`
    INSERT INTO events (id, event_type, zone, latitude, longitude, severity, detected_at, affected_workers, triggered_claims, description, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'live_simulation')
  `).run(eventId, template.type, zone, coords.lat, coords.lng, severity, now, desc);

  broadcast({ type: "EVENT_DETECTED", event: { id: eventId, event_type: template.type, zone, severity, description: desc, detected_at: now } });

  // Wait 1.5s then find affected policies
  await sleep(1500);
  const activePolicies = db.prepare(`
    SELECT p.*, w.latitude, w.longitude, w.risk_profile
    FROM policies p
    JOIN workers w ON p.worker_id = w.id
    WHERE p.status = 'active' AND p.zone = ?
  `).all(zone);

  if (activePolicies.length === 0) {
    broadcast({ type: "NO_POLICIES_AFFECTED", message: `No active policies found in ${zone}` });
    db.prepare("UPDATE events SET affected_workers = 0, triggered_claims = 0 WHERE id = ?").run(eventId);
    return;
  }

  broadcast({ type: "POLICIES_MATCHED", count: activePolicies.length, zone, message: `${activePolicies.length} active polic${activePolicies.length > 1 ? "ies" : "y"} found in affected zone` });

  let claimCount = 0;

  for (const policy of activePolicies) {
    await sleep(800);

    // Run fraud detection
    const fraud = calculateFraudScore(policy.worker_id, eventId, policy.id);
    broadcast({ type: "FRAUD_CHECK_RUNNING", workerId: policy.worker_id, workerName: policy.worker_name });
    await sleep(700);

    const action = determineClaimAction(fraud.score, fraud.gpsAnomaly);
    const claimId = `C-SIM-${Date.now()}-${policy.worker_id}`;
    const claimAmount = Math.round(policy.coverage_amount * (0.4 + Math.random() * 0.35));
    const processedAt = new Date(Date.now() + 2000).toISOString();
    const paidAt = action === "auto_approve" ? new Date(Date.now() + 4000).toISOString() : null;
    const status = action === "auto_approve" ? "paid" : action === "auto_reject" ? "rejected" : "pending";

    db.prepare(`
      INSERT INTO claims (id, policy_id, worker_id, worker_name, event_id, event_type, claim_amount, status, detected_at, processed_at, paid_at, fraud_score, gps_anomaly, fraud_reasons)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(claimId, policy.id, policy.worker_id, policy.worker_name, eventId, template.type, claimAmount, status, now, processedAt, paidAt, fraud.score, fraud.gpsAnomaly ? 1 : 0, JSON.stringify(fraud.reasons));

    claimCount++;

    broadcast({
      type: "CLAIM_PROCESSED",
      claim: {
        id: claimId,
        workerName: policy.worker_name,
        workerId: policy.worker_id,
        amount: claimAmount,
        status,
        fraudScore: fraud.score,
        gpsAnomaly: fraud.gpsAnomaly,
        fraudReasons: fraud.reasons,
        action,
        eventType: template.type,
        zone,
      }
    });

    // If paid, send payment event
    if (status === "paid") {
      await sleep(600);
      broadcast({ type: "PAYMENT_SENT", workerName: policy.worker_name, amount: claimAmount });
    }
  }

  // Update event stats
  db.prepare("UPDATE events SET affected_workers = ?, triggered_claims = ? WHERE id = ?")
    .run(activePolicies.length, claimCount, eventId);

  broadcast({
    type: "EVENT_COMPLETE",
    eventId,
    totalClaims: claimCount,
    zone,
    message: `Event processing complete. ${claimCount} claim(s) auto-processed.`
  });
}

function broadcast(data) {
  if (broadcastFn) broadcastFn(data);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
