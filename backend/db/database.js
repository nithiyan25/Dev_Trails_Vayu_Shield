import { DatabaseSync } from "node:sqlite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "vayushield.db");

let db;

export function getDb() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA foreign_keys = ON");
  }
  return db;
}

export function initDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      zone TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      risk_profile TEXT NOT NULL DEFAULT 'medium',
      active_policies INTEGER NOT NULL DEFAULT 0,
      total_claims INTEGER NOT NULL DEFAULT 0,
      joined_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      worker_id TEXT NOT NULL,
      worker_name TEXT NOT NULL,
      zone TEXT NOT NULL,
      week_number INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      premium REAL NOT NULL,
      coverage_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      triggers TEXT NOT NULL DEFAULT 'extreme_weather,flood,curfew,traffic_disruption',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (worker_id) REFERENCES workers(id)
    );
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      zone TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      severity INTEGER NOT NULL,
      detected_at TEXT NOT NULL,
      affected_workers INTEGER NOT NULL DEFAULT 0,
      triggered_claims INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      policy_id TEXT NOT NULL,
      worker_id TEXT NOT NULL,
      worker_name TEXT NOT NULL,
      event_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      claim_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      detected_at TEXT NOT NULL,
      processed_at TEXT,
      paid_at TEXT,
      fraud_score INTEGER NOT NULL DEFAULT 0,
      gps_anomaly INTEGER NOT NULL DEFAULT 0,
      fraud_reasons TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (policy_id) REFERENCES policies(id),
      FOREIGN KEY (worker_id) REFERENCES workers(id),
      FOREIGN KEY (event_id) REFERENCES events(id)
    );
    CREATE TABLE IF NOT EXISTS simulation_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const count = db.prepare("SELECT COUNT(*) as cnt FROM workers").get();
  if (count.cnt === 0) seedDatabase(db);

  console.log("✅ Database initialized");
}

function seedDatabase(db) {
  const workers = [
    { id: "W001", name: "Rajesh Kumar",  phone: "+91-9876543210", zone: "North Delhi - Rohini",       lat: 28.7491, lng: 77.1170, risk: "medium", active: 1, claims: 2, joined: "2025-12-15" },
    { id: "W002", name: "Priya Sharma",  phone: "+91-9876543211", zone: "South Delhi - Saket",        lat: 28.5244, lng: 77.2066, risk: "low",    active: 1, claims: 0, joined: "2026-01-10" },
    { id: "W003", name: "Amit Patel",    phone: "+91-9876543212", zone: "Mumbai - Andheri",           lat: 19.1136, lng: 72.8697, risk: "high",   active: 1, claims: 5, joined: "2025-11-20" },
    { id: "W004", name: "Sneha Reddy",   phone: "+91-9876543213", zone: "Bangalore - Koramangala",    lat: 12.9352, lng: 77.6245, risk: "low",    active: 1, claims: 1, joined: "2026-02-01" },
    { id: "W005", name: "Vikram Singh",  phone: "+91-9876543214", zone: "East Delhi - Laxmi Nagar",   lat: 28.6341, lng: 77.2768, risk: "high",   active: 1, claims: 3, joined: "2025-10-05" },
    { id: "W006", name: "Anjali Mehta",  phone: "+91-9876543215", zone: "Mumbai - Bandra",            lat: 19.0596, lng: 72.8295, risk: "medium", active: 1, claims: 2, joined: "2025-12-20" },
  ];
  const insertWorker = db.prepare(`INSERT INTO workers (id,name,phone,zone,latitude,longitude,risk_profile,active_policies,total_claims,joined_date) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  for (const w of workers) insertWorker.run(w.id,w.name,w.phone,w.zone,w.lat,w.lng,w.risk,w.active,w.claims,w.joined);

  const policies = [
    { id:"P001",wid:"W001",wname:"Rajesh Kumar",zone:"North Delhi - Rohini",      wk:11,start:"2026-03-17",end:"2026-03-23",premium:125,coverage:5000,status:"active"  },
    { id:"P002",wid:"W002",wname:"Priya Sharma",zone:"South Delhi - Saket",       wk:11,start:"2026-03-17",end:"2026-03-23",premium:95, coverage:4500,status:"active"  },
    { id:"P003",wid:"W003",wname:"Amit Patel",  zone:"Mumbai - Andheri",          wk:11,start:"2026-03-17",end:"2026-03-23",premium:185,coverage:6000,status:"active"  },
    { id:"P004",wid:"W004",wname:"Sneha Reddy", zone:"Bangalore - Koramangala",   wk:11,start:"2026-03-17",end:"2026-03-23",premium:85, coverage:4000,status:"active"  },
    { id:"P005",wid:"W005",wname:"Vikram Singh",zone:"East Delhi - Laxmi Nagar",  wk:11,start:"2026-03-17",end:"2026-03-23",premium:165,coverage:5500,status:"active"  },
    { id:"P006",wid:"W001",wname:"Rajesh Kumar",zone:"North Delhi - Rohini",      wk:10,start:"2026-03-10",end:"2026-03-16",premium:120,coverage:5000,status:"expired" },
    { id:"P007",wid:"W006",wname:"Anjali Mehta",zone:"Mumbai - Bandra",           wk:11,start:"2026-03-17",end:"2026-03-23",premium:145,coverage:5200,status:"active"  },
  ];
  const insertPolicy = db.prepare(`INSERT INTO policies (id,worker_id,worker_name,zone,week_number,start_date,end_date,premium,coverage_amount,status) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  for (const p of policies) insertPolicy.run(p.id,p.wid,p.wname,p.zone,p.wk,p.start,p.end,p.premium,p.coverage,p.status);

  const events = [
    { id:"E001",type:"extreme_weather",   zone:"North Delhi - Rohini",    lat:28.7491,lng:77.1170,sev:8,det:"2026-03-18T14:30:00Z",aff:3,trig:2,desc:"Heavy rainfall with winds exceeding 60 km/h",        src:"weather_api"},
    { id:"E002",type:"flood",             zone:"Mumbai - Andheri",        lat:19.1136,lng:72.8697,sev:9,det:"2026-03-19T08:15:00Z",aff:5,trig:4,desc:"Waterlogging reaching 2-3 feet in low-lying areas", src:"iot_sensor" },
    { id:"E003",type:"curfew",            zone:"East Delhi - Laxmi Nagar",lat:28.6341,lng:77.2768,sev:7,det:"2026-03-15T20:00:00Z",aff:2,trig:2,desc:"Local curfew imposed from 8 PM to 6 AM",            src:"govt_api"   },
    { id:"E004",type:"traffic_disruption",zone:"Mumbai - Bandra",         lat:19.0596,lng:72.8295,sev:6,det:"2026-03-17T17:45:00Z",aff:4,trig:1,desc:"Major road closure due to infrastructure work",    src:"traffic_api"},
  ];
  const insertEvent = db.prepare(`INSERT INTO events (id,event_type,zone,latitude,longitude,severity,detected_at,affected_workers,triggered_claims,description,source) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  for (const e of events) insertEvent.run(e.id,e.type,e.zone,e.lat,e.lng,e.sev,e.det,e.aff,e.trig,e.desc,e.src);

  const claims = [
    { id:"C001",pid:"P001",wid:"W001",wname:"Rajesh Kumar",eid:"E001",etype:"extreme_weather",   amt:2500,status:"paid",    det:"2026-03-18T14:35:00Z",proc:"2026-03-18T15:00:00Z",paid:"2026-03-18T15:30:00Z",fraud:12,gps:0,reasons:"[]"},
    { id:"C002",pid:"P003",wid:"W003",wname:"Amit Patel",  eid:"E002",etype:"flood",             amt:3000,status:"approved",det:"2026-03-19T08:20:00Z",proc:"2026-03-19T09:00:00Z",paid:null,                   fraud:8, gps:0,reasons:"[]"},
    { id:"C003",pid:"P005",wid:"W005",wname:"Vikram Singh",eid:"E003",etype:"curfew",            amt:2750,status:"pending", det:"2026-03-15T20:05:00Z",proc:null,                  paid:null,                   fraud:65,gps:1,reasons:'["GPS velocity anomaly: 142km in 8min","High claim frequency: 3 claims in 4 weeks"]'},
    { id:"C004",pid:"P002",wid:"W002",wname:"Priya Sharma",eid:"E004",etype:"traffic_disruption",amt:2250,status:"rejected",det:"2026-03-17T17:50:00Z",proc:"2026-03-18T10:00:00Z",paid:null,                   fraud:85,gps:1,reasons:'["GPS spoofing detected: impossible location jump","Zone mismatch: claim zone differs from policy zone","Fraud pattern: 2nd claim this week"]'},
    { id:"C005",pid:"P003",wid:"W003",wname:"Amit Patel",  eid:"E001",etype:"extreme_weather",   amt:3000,status:"paid",    det:"2026-03-18T14:40:00Z",proc:"2026-03-18T15:15:00Z",paid:"2026-03-18T16:00:00Z",fraud:15,gps:0,reasons:"[]"},
  ];
  const insertClaim = db.prepare(`INSERT INTO claims (id,policy_id,worker_id,worker_name,event_id,event_type,claim_amount,status,detected_at,processed_at,paid_at,fraud_score,gps_anomaly,fraud_reasons) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const c of claims) insertClaim.run(c.id,c.pid,c.wid,c.wname,c.eid,c.etype,c.amt,c.status,c.det,c.proc,c.paid,c.fraud,c.gps,c.reasons);

  console.log("✅ Database seeded with initial data");
}
