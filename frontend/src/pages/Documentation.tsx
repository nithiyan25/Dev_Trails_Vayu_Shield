import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Database, Server, Brain, Shield, FileCode, Package } from "lucide-react";

export default function Documentation() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-gray-900 mb-2">Technical Documentation</h2>
        <p className="text-gray-600">Complete backend architecture and implementation guide</p>
      </div>

      <Tabs defaultValue="database" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="database">
            <Database className="w-4 h-4 mr-2" />
            Database
          </TabsTrigger>
          <TabsTrigger value="express">
            <Server className="w-4 h-4 mr-2" />
            Express
          </TabsTrigger>
          <TabsTrigger value="package">
            <Package className="w-4 h-4 mr-2" />
            Package.json
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Brain className="w-4 h-4 mr-2" />
            AI/ML
          </TabsTrigger>
          <TabsTrigger value="fraud">
            <Shield className="w-4 h-4 mr-2" />
            Fraud Detection
          </TabsTrigger>
          <TabsTrigger value="structure">
            <FileCode className="w-4 h-4 mr-2" />
            Structure
          </TabsTrigger>
        </TabsList>

        <TabsContent value="database" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>PostgreSQL Database Schema (SQL DDL)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-slate-100 text-slate-800 p-6 rounded-lg overflow-x-auto">
                  <pre className="text-sm">{`-- Workers Table
CREATE TABLE workers (
    worker_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    zone VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    risk_profile VARCHAR(20) CHECK (risk_profile IN ('low', 'medium', 'high')) NOT NULL,
    active_policies INTEGER DEFAULT 0,
    total_claims INTEGER DEFAULT 0,
    joined_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_workers_zone ON workers(zone);
CREATE INDEX idx_workers_risk ON workers(risk_profile);
CREATE INDEX idx_workers_location ON workers(latitude, longitude);

-- Weekly Policies Table
CREATE TABLE weekly_policies (
    policy_id VARCHAR(50) PRIMARY KEY,
    worker_id VARCHAR(50) NOT NULL REFERENCES workers(worker_id),
    zone VARCHAR(255) NOT NULL,
    week_number INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    premium DECIMAL(10, 2) NOT NULL,
    coverage_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('active', 'expired', 'cancelled')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_policies_worker ON weekly_policies(worker_id);
CREATE INDEX idx_policies_status ON weekly_policies(status);
CREATE INDEX idx_policies_dates ON weekly_policies(start_date, end_date);
CREATE INDEX idx_policies_week ON weekly_policies(week_number);

-- Parametric Events Table
CREATE TABLE parametric_events (
    event_id VARCHAR(50) PRIMARY KEY,
    event_type VARCHAR(50) CHECK (event_type IN ('extreme_weather', 'flood', 'curfew', 'traffic_disruption')) NOT NULL,
    zone VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    severity INTEGER CHECK (severity BETWEEN 1 AND 10) NOT NULL,
    detected_at TIMESTAMP NOT NULL,
    affected_workers INTEGER DEFAULT 0,
    triggered_claims INTEGER DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_events_type ON parametric_events(event_type);
CREATE INDEX idx_events_zone ON parametric_events(zone);
CREATE INDEX idx_events_severity ON parametric_events(severity DESC);
CREATE INDEX idx_events_detected ON parametric_events(detected_at DESC);
CREATE INDEX idx_events_location ON parametric_events(latitude, longitude);

-- Automated Claims Table
CREATE TABLE automated_claims (
    claim_id VARCHAR(50) PRIMARY KEY,
    policy_id VARCHAR(50) NOT NULL REFERENCES weekly_policies(policy_id),
    worker_id VARCHAR(50) NOT NULL REFERENCES workers(worker_id),
    event_id VARCHAR(50) NOT NULL REFERENCES parametric_events(event_id),
    event_type VARCHAR(50) NOT NULL,
    claim_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('pending', 'approved', 'paid', 'rejected')) NOT NULL,
    detected_at TIMESTAMP NOT NULL,
    processed_at TIMESTAMP,
    paid_at TIMESTAMP,
    fraud_score INTEGER CHECK (fraud_score BETWEEN 0 AND 100) DEFAULT 0,
    gps_anomaly BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_claims_policy ON automated_claims(policy_id);
CREATE INDEX idx_claims_worker ON automated_claims(worker_id);
CREATE INDEX idx_claims_event ON automated_claims(event_id);
CREATE INDEX idx_claims_status ON automated_claims(status);
CREATE INDEX idx_claims_fraud ON automated_claims(fraud_score DESC);
CREATE INDEX idx_claims_detected ON automated_claims(detected_at DESC);

-- Historical Weather Data Table (for AI/ML Training)
CREATE TABLE historical_weather_data (
    weather_id SERIAL PRIMARY KEY,
    zone VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    date DATE NOT NULL,
    week_number INTEGER NOT NULL,
    rainfall_mm DECIMAL(6, 2),
    temperature_c DECIMAL(5, 2),
    wind_speed_kmh DECIMAL(5, 2),
    humidity_percent DECIMAL(5, 2),
    severity_score INTEGER CHECK (severity_score BETWEEN 1 AND 10),
    incidents_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_weather_zone ON historical_weather_data(zone);
CREATE INDEX idx_weather_date ON historical_weather_data(date DESC);
CREATE INDEX idx_weather_week ON historical_weather_data(week_number);
CREATE INDEX idx_weather_severity ON historical_weather_data(severity_score DESC);

-- GPS Tracking Table (for Fraud Detection)
CREATE TABLE gps_tracking (
    tracking_id SERIAL PRIMARY KEY,
    worker_id VARCHAR(50) NOT NULL REFERENCES workers(worker_id),
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    speed_kmh DECIMAL(6, 2),
    is_legitimate BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_gps_worker ON gps_tracking(worker_id);
CREATE INDEX idx_gps_timestamp ON gps_tracking(timestamp DESC);
CREATE INDEX idx_gps_legitimate ON gps_tracking(is_legitimate);

-- Transaction Ledger Table
CREATE TABLE transaction_ledger (
    transaction_id SERIAL PRIMARY KEY,
    claim_id VARCHAR(50) REFERENCES automated_claims(claim_id),
    policy_id VARCHAR(50) REFERENCES weekly_policies(policy_id),
    transaction_type VARCHAR(20) CHECK (transaction_type IN ('premium_collected', 'claim_payout')) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_gateway VARCHAR(50), -- 'razorpay', 'stripe', etc.
    transaction_ref VARCHAR(255) UNIQUE,
    status VARCHAR(20) CHECK (status IN ('pending', 'completed', 'failed')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ledger_claim ON transaction_ledger(claim_id);
CREATE INDEX idx_ledger_policy ON transaction_ledger(policy_id);
CREATE INDEX idx_ledger_type ON transaction_ledger(transaction_type);
CREATE INDEX idx_ledger_status ON transaction_ledger(status);
CREATE INDEX idx_ledger_created ON transaction_ledger(created_at DESC);`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="express" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Express Server Architecture</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-slate-100 text-slate-800 p-6 rounded-lg overflow-x-auto">
                  <pre className="text-sm">{`// server.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cron = require('node-cron');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/workers', require('./routes/workers'));
app.use('/api/policies', require('./routes/policies'));
app.use('/api/events', require('./routes/events'));
app.use('/api/claims', require('./routes/claims'));
app.use('/api/webhooks', require('./routes/webhooks'));

// Cron Jobs
// Check for parametric events every 15 minutes
cron.schedule('*/15 * * * *', async () => {
  const eventService = require('./services/eventService');
  await eventService.checkForNewEvents();
});

// Process pending claims every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  const claimService = require('./services/claimService');
  await claimService.processPendingClaims();
});

// Auto-renew weekly policies at midnight
cron.schedule('0 0 * * 0', async () => {
  const policyService = require('./services/policyService');
  await policyService.renewWeeklyPolicies();
});

app.listen(PORT, () => {
  console.log(\`SafeGig Insurance API running on port \${PORT}\`);
});

module.exports = { app, pool };`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="package" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Backend package.json</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-100 text-slate-800 p-6 rounded-lg overflow-x-auto">
                <pre className="text-sm">{`{
  "name": "safegig-insurance-backend",
  "version": "1.0.0",
  "description": "Parametric Insurance Platform for Q-Commerce Workers",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest --coverage",
    "migrate": "node scripts/migrate.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.3",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "dotenv": "^16.3.1",
    "node-cron": "^3.0.3",
    "axios": "^1.6.2",
    "@tensorflow/tfjs-node": "^4.15.0",
    "natural": "^6.10.4",
    "geolib": "^3.3.4",
    "razorpay": "^2.9.2",
    "stripe": "^14.10.0",
    "joi": "^17.11.0",
    "winston": "^3.11.0",
    "bull": "^4.12.0",
    "redis": "^4.6.12",
    "jsonwebtoken": "^9.0.2",
    "bcrypt": "^5.1.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.2",
    "jest": "^29.7.0",
    "supertest": "^6.3.3",
    "eslint": "^8.56.0"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}`}</pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI/ML Premium Calculation Service</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-slate-100 text-slate-800 p-6 rounded-lg overflow-x-auto">
                  <pre className="text-sm">{`// services/premiumCalculationService.js
const tf = require('@tensorflow/tfjs-node');
const { pool } = require('../server');

/**
 * Calculate dynamic weekly premium using historical weather data and zone risk
 * @param {string} workerId - Worker ID
 * @param {string} zone - Geographic zone
 * @param {number} baseCoverage - Base coverage amount
 * @returns {Promise<number>} - Calculated premium
 */
async function calculateDynamicWeeklyPremium(workerId, zone, baseCoverage) {
  try {
    // 1. Fetch historical weather data for the zone (last 12 weeks)
    const weatherQuery = \`
      SELECT 
        zone,
        week_number,
        AVG(rainfall_mm) as avg_rainfall,
        AVG(temperature_c) as avg_temperature,
        AVG(wind_speed_kmh) as avg_wind_speed,
        AVG(severity_score) as avg_severity,
        SUM(incidents_count) as total_incidents
      FROM historical_weather_data
      WHERE zone = $1
        AND date >= CURRENT_DATE - INTERVAL '84 days'
      GROUP BY zone, week_number
      ORDER BY week_number DESC
    \`;
    
    const { rows: weatherHistory } = await pool.query(weatherQuery, [zone]);

    // 2. Fetch worker's claim history
    const claimHistoryQuery = \`
      SELECT COUNT(*) as total_claims,
             SUM(claim_amount) as total_payout
      FROM automated_claims
      WHERE worker_id = $1
        AND status IN ('approved', 'paid')
    \`;
    
    const { rows: claimHistory } = await pool.query(claimHistoryQuery, [workerId]);

    // 3. Calculate risk factors
    const baseRiskScore = calculateBaseRiskScore(weatherHistory);
    const workerRiskMultiplier = calculateWorkerRiskMultiplier(
      claimHistory[0].total_claims || 0,
      claimHistory[0].total_payout || 0
    );

    // 4. Seasonal adjustment (monsoon season = higher risk)
    const currentMonth = new Date().getMonth();
    const seasonalMultiplier = (currentMonth >= 5 && currentMonth <= 9) ? 1.3 : 1.0;

    // 5. ML-based prediction using TensorFlow.js
    const mlAdjustment = await predictRiskAdjustment(weatherHistory, zone);

    // 6. Calculate final premium
    const baseRate = 0.025; // 2.5% of coverage
    const premium = baseCoverage * baseRate * 
                    baseRiskScore * 
                    workerRiskMultiplier * 
                    seasonalMultiplier * 
                    mlAdjustment;

    // 7. Apply bounds (min: 50, max: 500)
    const finalPremium = Math.max(50, Math.min(500, Math.round(premium)));

    return finalPremium;

  } catch (error) {
    console.error('Premium calculation error:', error);
    // Fallback to default premium
    return Math.round(baseCoverage * 0.025);
  }
}

/**
 * Calculate base risk score from weather patterns
 */
function calculateBaseRiskScore(weatherHistory) {
  if (!weatherHistory || weatherHistory.length === 0) return 1.0;

  let riskScore = 1.0;
  
  weatherHistory.forEach(week => {
    if (week.avg_rainfall > 50) riskScore += 0.1; // Heavy rainfall
    if (week.avg_wind_speed > 40) riskScore += 0.08; // Strong winds
    if (week.avg_severity >= 7) riskScore += 0.15; // High severity events
    if (week.total_incidents > 3) riskScore += 0.12; // Multiple incidents
  });

  return Math.min(riskScore, 2.5); // Cap at 2.5x
}

/**
 * Calculate worker-specific risk multiplier
 */
function calculateWorkerRiskMultiplier(totalClaims, totalPayout) {
  let multiplier = 1.0;

  if (totalClaims > 5) multiplier += 0.2;
  if (totalClaims > 10) multiplier += 0.3;
  
  if (totalPayout > 10000) multiplier += 0.15;
  if (totalPayout > 25000) multiplier += 0.25;

  return Math.min(multiplier, 2.0); // Cap at 2.0x
}

/**
 * ML-based risk adjustment using TensorFlow.js
 * This is a simplified example - in production, train on historical data
 */
async function predictRiskAdjustment(weatherHistory, zone) {
  try {
    // Prepare input features
    const features = weatherHistory.slice(0, 4).map(week => [
      week.avg_rainfall / 100,
      week.avg_temperature / 40,
      week.avg_wind_speed / 100,
      week.avg_severity / 10,
      week.total_incidents / 10
    ]).flat();

    // Pad if insufficient data
    while (features.length < 20) features.push(0);

    // Create tensor
    const inputTensor = tf.tensor2d([features], [1, 20]);

    // Simple neural network model (in production, load pre-trained model)
    const model = tf.sequential({
      layers: [
        tf.layers.dense({ units: 32, activation: 'relu', inputShape: [20] }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 16, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'sigmoid' })
      ]
    });

    // Predict risk adjustment (0.5 to 1.5 range)
    const prediction = model.predict(inputTensor);
    const adjustment = await prediction.data();
    
    return 0.5 + (adjustment[0] * 1.0); // Scale to 0.5-1.5

  } catch (error) {
    console.error('ML prediction error:', error);
    return 1.0; // Fallback to neutral adjustment
  }
}

module.exports = {
  calculateDynamicWeeklyPremium
};`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fraud" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Fraud Detection Service - GPS Spoofing Detection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-slate-100 text-slate-800 p-6 rounded-lg overflow-x-auto">
                  <pre className="text-sm">{`// services/fraudDetectionService.js
const geolib = require('geolib');
const { pool } = require('../server');

/**
 * Detect GPS spoofing anomalies by analyzing movement patterns
 * @param {string} workerId - Worker ID
 * @param {number} claimLatitude - Claim location latitude
 * @param {number} claimLongitude - Claim location longitude
 * @param {Date} claimTimestamp - When claim was detected
 * @returns {Promise<Object>} - Fraud detection result
 */
async function detectGPSSpoofing(workerId, claimLatitude, claimLongitude, claimTimestamp) {
  try {
    // 1. Fetch last 5 legitimate GPS pings before the claim
    const gpsQuery = \`
      SELECT latitude, longitude, timestamp, speed_kmh
      FROM gps_tracking
      WHERE worker_id = $1
        AND timestamp < $2
        AND is_legitimate = true
      ORDER BY timestamp DESC
      LIMIT 5
    \`;

    const { rows: gpsPings } = await pool.query(gpsQuery, [workerId, claimTimestamp]);

    if (gpsPings.length === 0) {
      return {
        fraudScore: 30,
        gpsAnomaly: false,
        reason: 'No historical GPS data - new worker',
        details: {}
      };
    }

    // 2. Get the most recent legitimate ping
    const lastPing = gpsPings[0];
    const timeDiffSeconds = (new Date(claimTimestamp) - new Date(lastPing.timestamp)) / 1000;
    const timeDiffHours = timeDiffSeconds / 3600;

    // 3. Calculate distance between last ping and claim location
    const distanceMeters = geolib.getDistance(
      { latitude: lastPing.latitude, longitude: lastPing.longitude },
      { latitude: claimLatitude, longitude: claimLongitude }
    );
    const distanceKm = distanceMeters / 1000;

    // 4. Calculate maximum possible travel distance
    // Assuming max average speed for gig workers: 40 km/h (including traffic)
    const MAX_SPEED_KMH = 40;
    const maxPossibleDistance = MAX_SPEED_KMH * timeDiffHours;

    // 5. Check for anomaly
    const isGPSAnomaly = distanceKm > maxPossibleDistance * 1.2; // 20% buffer

    // 6. Calculate fraud score components
    let fraudScore = 0;

    // Distance anomaly score (0-40 points)
    if (distanceKm > maxPossibleDistance) {
      const excessRatio = distanceKm / maxPossibleDistance;
      fraudScore += Math.min(40, excessRatio * 20);
    }

    // Speed analysis (0-30 points)
    const impliedSpeed = distanceKm / timeDiffHours;
    if (impliedSpeed > 60) fraudScore += 20; // Unrealistic speed
    else if (impliedSpeed > 40) fraudScore += 10;

    // Pattern analysis (0-30 points)
    const patternScore = await analyzeMovementPattern(gpsPings, {
      latitude: claimLatitude,
      longitude: claimLongitude,
      timestamp: claimTimestamp
    });
    fraudScore += patternScore;

    // 7. Calculate final fraud score (0-100)
    fraudScore = Math.min(100, Math.round(fraudScore));

    return {
      fraudScore,
      gpsAnomaly: isGPSAnomaly,
      reason: isGPSAnomaly ? 
        'Distance exceeds maximum possible travel distance' : 
        'GPS location verified',
      details: {
        lastPingLocation: { lat: lastPing.latitude, lng: lastPing.longitude },
        claimLocation: { lat: claimLatitude, lng: claimLongitude },
        distanceKm: distanceKm.toFixed(2),
        timeDiffHours: timeDiffHours.toFixed(2),
        maxPossibleDistance: maxPossibleDistance.toFixed(2),
        impliedSpeed: impliedSpeed.toFixed(2),
        threshold: (maxPossibleDistance * 1.2).toFixed(2)
      }
    };

  } catch (error) {
    console.error('GPS spoofing detection error:', error);
    return {
      fraudScore: 50,
      gpsAnomaly: false,
      reason: 'Error in fraud detection - manual review required',
      details: {}
    };
  }
}

/**
 * Analyze movement patterns for additional fraud indicators
 */
async function analyzeMovementPattern(historicalPings, claimLocation) {
  let patternScore = 0;

  // Check for sudden location jumps
  for (let i = 0; i < historicalPings.length - 1; i++) {
    const ping1 = historicalPings[i];
    const ping2 = historicalPings[i + 1];
    
    const timeDiff = (new Date(ping1.timestamp) - new Date(ping2.timestamp)) / 1000 / 3600;
    const distance = geolib.getDistance(
      { latitude: ping1.latitude, longitude: ping1.longitude },
      { latitude: ping2.latitude, longitude: ping2.longitude }
    ) / 1000;
    
    const speed = distance / timeDiff;
    
    if (speed > 80) patternScore += 5; // Unrealistic jump
  }

  // Check if claim location is within worker's typical zone
  const avgLat = historicalPings.reduce((sum, p) => sum + parseFloat(p.latitude), 0) / historicalPings.length;
  const avgLng = historicalPings.reduce((sum, p) => sum + parseFloat(p.longitude), 0) / historicalPings.length;
  
  const distanceFromTypicalZone = geolib.getDistance(
    { latitude: avgLat, longitude: avgLng },
    { latitude: claimLocation.latitude, longitude: claimLocation.longitude }
  ) / 1000;

  if (distanceFromTypicalZone > 50) patternScore += 10; // Outside typical zone

  return Math.min(30, patternScore);
}

/**
 * SQL query to detect GPS anomalies in batch processing
 */
const GPS_ANOMALY_DETECTION_QUERY = \`
  WITH last_legitimate_ping AS (
    SELECT DISTINCT ON (worker_id)
      worker_id,
      latitude as last_lat,
      longitude as last_lng,
      timestamp as last_ping_time
    FROM gps_tracking
    WHERE is_legitimate = true
      AND timestamp < NOW() - INTERVAL '5 minutes'
    ORDER BY worker_id, timestamp DESC
  ),
  recent_claims AS (
    SELECT 
      c.claim_id,
      c.worker_id,
      c.detected_at,
      e.latitude as claim_lat,
      e.longitude as claim_lng
    FROM automated_claims c
    JOIN parametric_events e ON c.event_id = e.event_id
    WHERE c.status = 'pending'
      AND c.fraud_score = 0  -- Not yet analyzed
  )
  SELECT 
    rc.claim_id,
    rc.worker_id,
    -- Calculate distance in km using ST_Distance for PostGIS
    -- Or use Haversine formula for standard PostgreSQL
    (
      6371 * acos(
        cos(radians(llp.last_lat)) * 
        cos(radians(rc.claim_lat)) * 
        cos(radians(rc.claim_lng) - radians(llp.last_lng)) + 
        sin(radians(llp.last_lat)) * 
        sin(radians(rc.claim_lat))
      )
    ) as distance_km,
    -- Calculate time difference in hours
    EXTRACT(EPOCH FROM (rc.detected_at - llp.last_ping_time)) / 3600 as time_diff_hours,
    -- Calculate max possible distance (40 km/h * time)
    (EXTRACT(EPOCH FROM (rc.detected_at - llp.last_ping_time)) / 3600 * 40) as max_possible_distance,
    -- Flag as anomaly if distance exceeds max possible * 1.2
    CASE 
      WHEN (
        6371 * acos(
          cos(radians(llp.last_lat)) * 
          cos(radians(rc.claim_lat)) * 
          cos(radians(rc.claim_lng) - radians(llp.last_lng)) + 
          sin(radians(llp.last_lat)) * 
          sin(radians(rc.claim_lat))
        )
      ) > (EXTRACT(EPOCH FROM (rc.detected_at - llp.last_ping_time)) / 3600 * 40 * 1.2)
      THEN true
      ELSE false
    END as gps_anomaly
  FROM recent_claims rc
  JOIN last_legitimate_ping llp ON rc.worker_id = llp.worker_id
  WHERE llp.last_ping_time IS NOT NULL;
\`;

module.exports = {
  detectGPSSpoofing,
  GPS_ANOMALY_DETECTION_QUERY
};`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="structure" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Express Server Folder Structure</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-100 text-slate-800 p-6 rounded-lg overflow-x-auto">
                <pre className="text-sm">{`safegig-insurance-backend/
│
├── server.js                          # Main Express server entry point
├── package.json                       # Dependencies and scripts
├── .env                               # Environment variables
├── .gitignore
│
├── config/
│   ├── database.js                    # Database connection config
│   ├── razorpay.js                    # Razorpay configuration
│   └── stripe.js                      # Stripe configuration
│
├── controllers/
│   ├── workerController.js            # Worker CRUD operations
│   ├── policyController.js            # Policy management
│   ├── eventController.js             # Event handling
│   ├── claimController.js             # Claim processing
│   └── webhookController.js           # Webhook handlers
│
├── routes/
│   ├── workers.js                     # GET/POST /api/workers
│   ├── policies.js                    # GET/POST /api/policies
│   ├── events.js                      # GET /api/events
│   ├── claims.js                      # GET /api/claims
│   └── webhooks.js                    # POST /api/webhooks/*
│
├── services/
│   ├── premiumCalculationService.js   # AI/ML premium calculation
│   ├── fraudDetectionService.js       # GPS spoofing detection
│   ├── eventService.js                # Parametric event monitoring
│   ├── claimService.js                # Automated claim processing
│   ├── policyService.js               # Policy lifecycle management
│   ├── paymentService.js              # Payment gateway integration
│   └── notificationService.js         # SMS/Email notifications
│
├── integrations/
│   ├── weatherAPI.js                  # Mock weather data API
│   ├── trafficAPI.js                  # Mock traffic data API
│   └── geolocationAPI.js              # Geofencing and GPS tracking
│
├── middleware/
│   ├── auth.js                        # JWT authentication
│   ├── validation.js                  # Request validation
│   ├── errorHandler.js                # Global error handling
│   └── rateLimiter.js                 # API rate limiting
│
├── models/
│   ├── Worker.js                      # Worker model and queries
│   ├── Policy.js                      # Policy model and queries
│   ├── Event.js                       # Event model and queries
│   └── Claim.js                       # Claim model and queries
│
├── utils/
│   ├── logger.js                      # Winston logger setup
│   ├── geoCalculations.js             # Geospatial calculations
│   └── dateHelpers.js                 # Week calculation helpers
│
├── jobs/
│   ├── cronJobs.js                    # Cron job definitions
│   ├── eventMonitor.js                # Event detection job
│   ├── claimProcessor.js              # Claim processing job
│   └── policyRenewal.js               # Weekly renewal job
│
├── tests/
│   ├── workers.test.js
│   ├── policies.test.js
│   ├── claims.test.js
│   └── fraudDetection.test.js
│
└── scripts/
    ├── migrate.js                     # Database migrations
    ├── seed.js                        # Sample data seeding
    └── trainModel.js                  # ML model training

---

Key Routes:

Workers:
  POST   /api/workers                  # Register new worker
  GET    /api/workers/:id              # Get worker details
  GET    /api/workers                  # List all workers
  PUT    /api/workers/:id              # Update worker profile

Policies:
  POST   /api/policies                 # Create weekly policy
  GET    /api/policies/:id             # Get policy details
  GET    /api/policies/worker/:workerId # Get worker's policies
  PUT    /api/policies/:id/renew       # Renew policy

Events:
  GET    /api/events                   # List parametric events
  GET    /api/events/:id               # Get event details
  GET    /api/events/zone/:zone        # Events by zone

Claims:
  GET    /api/claims                   # List all claims
  GET    /api/claims/:id               # Get claim details
  GET    /api/claims/worker/:workerId  # Worker's claims
  PUT    /api/claims/:id/approve       # Approve claim
  PUT    /api/claims/:id/reject        # Reject claim

Webhooks:
  POST   /api/webhooks/weather         # Weather API webhook
  POST   /api/webhooks/traffic         # Traffic API webhook
  POST   /api/webhooks/payment         # Payment gateway webhook`}</pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
