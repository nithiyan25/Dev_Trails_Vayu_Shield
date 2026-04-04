const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const BASE = `${BASE_URL}/api`;

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Workers ──────────────────────────────────────────────────
export const workersApi = {
  list:    ()           => req<Worker[]>("/workers"),
  get:     (id: string) => req<Worker>(`/workers/${id}`),
  pricing: (id: string) => req<PricingResult>(`/workers/${id}/pricing`),
  create:  (data: Partial<Worker>) => req<Worker>("/workers", { method: "POST", body: JSON.stringify(data) }),
};

// ── Policies ─────────────────────────────────────────────────
export const policiesApi = {
  list:    (params?: { status?: string; workerId?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return req<Policy[]>(`/policies${qs ? `?${qs}` : ""}`);
  },
  summary: () => req<PolicySummary>("/policies/summary"),
  create:  (data: { workerId: string; weekNumber?: number }) =>
    req<Policy>("/policies", { method: "POST", body: JSON.stringify(data) }),
};

// ── Events ───────────────────────────────────────────────────
export const eventsApi = {
  list:     (params?: { zone?: string; type?: string; limit?: number }) => {
    const qs = new URLSearchParams(params as any).toString();
    return req<ParametricEvent[]>(`/events${qs ? `?${qs}` : ""}`);
  },
  stats:    () => req<EventStats>("/events/stats"),
  zoneRisk: () => req<ZoneRisk[]>("/events/zone-risk"),
  create:   (data: Partial<ParametricEvent>) =>
    req<ParametricEvent>("/events", { method: "POST", body: JSON.stringify(data) }),
};

// ── Claims ───────────────────────────────────────────────────
export const claimsApi = {
  list:       (params?: { status?: string; workerId?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return req<Claim[]>(`/claims${qs ? `?${qs}` : ""}`);
  },
  stats:      () => req<ClaimStats>("/claims/stats"),
  updateStatus: (id: string, status: string) =>
    req<Claim>(`/claims/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
};

// ── Analytics ────────────────────────────────────────────────
export const analyticsApi = {
  get: () => req<AnalyticsData>("/analytics"),
};

// ── Simulation ───────────────────────────────────────────────
export const simulationApi = {
  start:  () => req("/simulation/start", { method: "POST" }),
  stop:   () => req("/simulation/stop", { method: "POST" }),
  status: () => req<{ running: boolean }>("/simulation/status"),
};

export const healthApi = {
  check: () => req<{ status: string }>("/health"),
};

// ── Types (frontend-facing) ──────────────────────────────────
export interface Worker {
  id: string; name: string; phone: string; zone: string;
  latitude: number; longitude: number;
  riskProfile: "low" | "medium" | "high";
  activePolicies: number; totalClaims: number; joinedDate: string;
}

export interface Policy {
  id: string; workerId: string; workerName: string; zone: string;
  weekNumber: number; startDate: string; endDate: string;
  premium: number; coverageAmount: number;
  status: "active" | "expired" | "cancelled";
}

export interface PolicySummary {
  active: number; expired: number; cancelled: number;
  totalPremiums: number; totalCoverage: number;
}

export interface ParametricEvent {
  id: string; eventType: string; zone: string;
  latitude: number; longitude: number; severity: number;
  detectedAt: string; affectedWorkers: number; triggeredClaims: number;
  description: string; source: string;
}

export interface EventStats {
  total: number; critical: number; affectedWorkers: number;
  triggeredClaims: number; byType: { event_type: string; cnt: number }[];
}

export interface Claim {
  id: string; policyId: string; workerId: string; workerName: string;
  eventId: string; eventType: string; claimAmount: number;
  status: "pending" | "approved" | "paid" | "rejected";
  detectedAt: string; processedAt: string | null; paidAt: string | null;
  fraudScore: number; gpsAnomaly: boolean; fraudReasons: string[];
}

export interface ClaimStats {
  paid: number; totalPaid: number; approved: number; totalApproved: number;
  pending: number; rejected: number; fraudAlerts: number;
}

export interface ZoneRisk {
  zone: string; riskScore: number; totalEvents: number;
  avgSeverity: number; maxSeverity: number; basePremium: number;
}

export interface PricingResult {
  basePremium: number; finalPremium: number; coverageAmount: number;
  finalMultiplier: number; zone: string; riskProfile: string;
  factors: { name: string; multiplier: number; value: string }[];
}

export interface AnalyticsData {
  weekly: { week: string; claims: number }[];
  riskDistribution: { name: string; value: number }[];
  zoneRisk: ZoneRisk[];
}
