export type RiskProfile = "low" | "medium" | "high";
export type ClaimStatus = "pending" | "approved" | "paid" | "rejected";
export type EventType = "extreme_weather" | "flood" | "curfew" | "traffic_disruption";

export interface Worker {
  id: string;
  name: string;
  phone: string;
  zone: string;
  latitude: number;
  longitude: number;
  riskProfile: RiskProfile;
  activePolicies: number;
  totalClaims: number;
  joinedDate: string;
}

export interface WeeklyPolicy {
  id: string;
  workerId: string;
  workerName: string;
  zone: string;
  weekNumber: number;
  startDate: string;
  endDate: string;
  premium: number;
  coverageAmount: number;
  status: "active" | "expired" | "cancelled";
}

export interface ParametricEvent {
  id: string;
  eventType: EventType;
  zone: string;
  latitude: number;
  longitude: number;
  severity: number; // 1-10
  detectedAt: string;
  affectedWorkers: number;
  triggeredClaims: number;
  description: string;
}

export interface AutomatedClaim {
  id: string;
  policyId: string;
  workerId: string;
  workerName: string;
  eventId: string;
  eventType: EventType;
  claimAmount: number;
  status: ClaimStatus;
  detectedAt: string;
  processedAt: string | null;
  paidAt: string | null;
  fraudScore: number; // 0-100, higher = more suspicious
  gpsAnomaly: boolean;
}
