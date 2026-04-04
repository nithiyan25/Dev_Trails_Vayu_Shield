#  VayuShield — Parametric Insurance for Bharat's Gig Economy

> **Guidewire DEVTrails 2026 Hackathon · Team submission**

VayuShield is a **real-time, end-to-end parametric insurance platform** for Q-Commerce delivery workers. Unlike static demos, VayuShield actually *runs* — it detects events, auto-triggers claims, runs transparent fraud detection, and processes payouts, all within seconds.

---

## What makes this different

| Feature | VayuShield | Generic "GigShield" |
|---|---|---|
| Backend | Node.js + SQLite (persistent) | Mock data only |
| Claims processing | Live automated pipeline | Static UI |
| Fraud detection | 5-factor transparent scoring | Single score, no explanation |
| Pricing | Dynamic engine (4 live factors) | Static lookup table |
| Real-time | WebSocket event simulation | None |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│              Frontend (React + Vite)             │
│  Dashboard · Workers · Policies · Events · Claims│
│  WebSocket hook → live event feed                │
└──────────────────┬──────────────────────────────┘
                   │ REST + WebSocket
┌──────────────────▼──────────────────────────────┐
│           Backend (Node.js + Express)            │
│                                                  │
│  ┌────────────────┐  ┌──────────────────────┐   │
│  │ Event Simulator│  │   Fraud Detector     │   │
│  │ (WebSocket)    │  │   (5-factor score)   │   │
│  └────────────────┘  └──────────────────────┘   │
│  ┌────────────────┐  ┌──────────────────────┐   │
│  │ Pricing Engine │  │   SQLite Database    │   │
│  │ (dynamic)      │  │   (persistent)       │   │
│  └────────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────┘
```

---

## Running the project

### Prerequisites
- Node.js 18+
- npm

### Backend
```bash
cd backend
npm install
npm run dev
# → API:       http://localhost:3001/api
# → WebSocket: ws://localhost:3001
```

### Frontend
```bash
# In project root
npm install
npm run dev
# → http://localhost:5173
```

---

## Live Simulation Demo

1. Open the app → you'll see **"ENGINE READY"** in the top bar
2. Click **"Start Simulation"** in the sidebar
3. Watch the live feed on the Dashboard:
   - ⚡ A parametric event fires in a random zone
   - 📋 Active policies in that zone are matched
   - 🔍 Fraud checks run per worker (transparent factor breakdown)
   - ✅/❌ Claims auto-approved or flagged
   - 💸 Payments processed for clean claims
4. Navigate to **Events** and **Claims** — new entries appear in real-time
5. New events fire every **15 seconds**

---

## Fraud Detection Engine

Each claim is scored across 5 factors:

| Factor | Weight | Logic |
|---|---|---|
| GPS velocity anomaly | 40 | Worker >50km from event epicenter |
| Zone mismatch | 20 | Claim zone ≠ policy zone |
| Claim frequency | 15 | 3+ claims in 28 days |
| New account | 5 | Account <30 days old |
| Prior rejections | 5 | Previous rejected claims |

- Score < 30 → **auto-approved**
- Score 30–70 → **manual review**
- Score ≥ 70 or GPS anomaly + score ≥ 50 → **auto-rejected**

---

## Dynamic Pricing Engine

Premium = `base_premium × zone_risk × claim_history × risk_profile × seasonal`

- **Zone risk**: adjusts based on recent event count + severity in the zone
- **Claim history**: higher if worker has many lifetime claims
- **Risk profile**: low/medium/high multiplier
- **Seasonal**: monsoon season (Jun–Sep) adds 20% surcharge

---

## API Reference

```
GET  /api/workers              — list all workers
GET  /api/workers/:id/pricing  — dynamic premium calculation
GET  /api/policies?status=active
POST /api/policies             — issue new policy (premium auto-calculated)
GET  /api/events?limit=30
GET  /api/events/zone-risk     — risk scores per zone
GET  /api/claims
GET  /api/claims/stats
PATCH /api/claims/:id/status   — manual approve/reject
POST /api/simulation/start
POST /api/simulation/stop
WS   ws://localhost:3001       — real-time event stream
```

---

## Tech Stack

**Frontend:** React 18 · TypeScript · Vite · Tailwind CSS v4 · Recharts · React Router v7 · shadcn/ui

**Backend:** Node.js · Express · better-sqlite3 · ws (WebSocket)
