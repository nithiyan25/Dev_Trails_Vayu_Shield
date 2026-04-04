import { useEffect, useState, useCallback } from "react";
import { claimsApi, type Claim } from "../services/api";
import { useSimContext } from "./Root";
import { DollarSign, CheckCircle, Clock, XCircle, AlertTriangle, ShieldAlert, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";

const STATUS_META = {
  paid:     { icon: CheckCircle, color: "#10b981", bg: "bg-emerald-500/15", border: "border-emerald-500/30", text: "text-emerald-400", label: "PAID" },
  approved: { icon: CheckCircle, color: "#3b82f6", bg: "bg-blue-500/15",    border: "border-blue-500/30",   text: "text-blue-400",    label: "APPROVED" },
  pending:  { icon: Clock,       color: "#f59e0b", bg: "bg-yellow-500/15",  border: "border-yellow-500/30", text: "text-yellow-400",  label: "PENDING" },
  rejected: { icon: XCircle,     color: "#ef4444", bg: "bg-red-500/15",     border: "border-red-500/30",    text: "text-red-400",     label: "REJECTED" },
};

function FraudPanel({ claim }: { claim: Claim }) {
  const score = claim.fraudScore;
  const barColor = score >= 70 ? "#ef4444" : score >= 50 ? "#f97316" : score >= 30 ? "#f59e0b" : "#10b981";
  const riskLabel = score >= 70 ? "HIGH RISK" : score >= 50 ? "MODERATE" : score >= 30 ? "LOW RISK" : "VERIFIED";

  return (
    <div className="mt-4 pt-4 border-t space-y-3" style={{ borderColor: "var(--color-border)" }}>
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
        Fraud Detection Analysis
      </p>

      {/* Score bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-border)" }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, backgroundColor: barColor }} />
        </div>
        <span className="text-sm font-bold font-mono" style={{ color: barColor }}>{score}</span>
        <span className="text-xs px-2 py-0.5 rounded font-medium" style={{ backgroundColor: `${barColor}20`, color: barColor }}>
          {riskLabel}
        </span>
      </div>

      {/* GPS anomaly */}
      <div className="flex items-center justify-between text-xs">
        <span style={{ color: "var(--color-text-muted)" }}>GPS anomaly detected</span>
        <span className={`px-2 py-0.5 rounded font-medium border ${claim.gpsAnomaly ? "bg-red-500/15 text-red-400 border-red-500/30" : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"}`}>
          {claim.gpsAnomaly ? "⚠ SUSPICIOUS" : "✓ VERIFIED"}
        </span>
      </div>

      {/* Fraud reasons */}
      {claim.fraudReasons && claim.fraudReasons.length > 0 && (
        <div className="rounded-lg p-3 border space-y-1.5" style={{ backgroundColor: "rgba(239,68,68,0.05)", borderColor: "rgba(239,68,68,0.2)" }}>
          <p className="text-xs font-semibold text-red-400">Flagged factors:</p>
          {claim.fraudReasons.map((r, i) => (
            <div key={i} className="flex items-start gap-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
              <span className="text-red-400 mt-0.5 flex-shrink-0">›</span>
              {r}
            </div>
          ))}
        </div>
      )}

      {claim.fraudReasons?.length === 0 && (
        <div className="rounded-lg p-3 border text-xs" style={{ backgroundColor: "rgba(16,185,129,0.05)", borderColor: "rgba(16,185,129,0.2)", color: "var(--color-text-muted)" }}>
          ✓ No fraud signals detected — claim auto-approved
        </div>
      )}
    </div>
  );
}

function PipelineSteps({ claim }: { claim: Claim }) {
  const steps = [
    { label: "Event Detected",    time: claim.detectedAt,    done: true },
    { label: "Fraud Check",       time: claim.processedAt,   done: !!claim.processedAt },
    { label: "Decision",          time: claim.processedAt,   done: !!claim.processedAt },
    { label: "Payment",           time: claim.paidAt,        done: !!claim.paidAt },
  ];

  return (
    <div className="flex items-center gap-0 mt-4 pt-4 border-t overflow-x-auto" style={{ borderColor: "var(--color-border)" }}>
      {steps.map((step, i) => (
        <div key={i} className="flex items-center">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
              step.done
                ? "border-blue-500 bg-blue-500 text-white"
                : "border-slate-300 bg-transparent text-slate-400"
            }`}>
              {step.done ? "✓" : i + 1}
            </div>
            <p className="text-xs whitespace-nowrap" style={{ color: step.done ? "var(--color-text-secondary)" : "var(--color-text-muted)" }}>
              {step.label}
            </p>
            {step.done && step.time && (
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                {new Date(step.time).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>
          {i < steps.length - 1 && (
            <div className={`h-0.5 w-12 mx-1 transition-all ${steps[i + 1].done ? "bg-blue-500" : "bg-gray-700"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function ClaimCard({ claim, onStatusChange }: { claim: Claim; onStatusChange: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const st = STATUS_META[claim.status] || STATUS_META.pending;
  const Icon = st.icon;

  const handleApprove = async () => {
    setUpdating(true);
    await claimsApi.updateStatus(claim.id, claim.status === "approved" ? "paid" : "approved").catch(console.error);
    onStatusChange();
    setUpdating(false);
  };

  const handleReject = async () => {
    setUpdating(true);
    await claimsApi.updateStatus(claim.id, "rejected").catch(console.error);
    onStatusChange();
    setUpdating(false);
  };

  return (
    <div className={`rounded-xl border transition-shadow hover:shadow-lg hover:shadow-black/10 ${
      claim.fraudScore > 60 || claim.gpsAnomaly ? "ring-1 ring-red-500/20" : ""
    }`} style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <p className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>{claim.workerName}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 ${st.bg} ${st.text} ${st.border}`}>
                <Icon className="w-3 h-3" />
                {st.label}
              </span>
              {(claim.fraudScore > 60 || claim.gpsAnomaly) && (
                <span className="text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 bg-red-500/15 text-red-400 border-red-500/30">
                  <ShieldAlert className="w-3 h-3" />
                  FRAUD ALERT
                </span>
              )}
            </div>
            <p className="text-xs font-mono mt-1" style={{ color: "var(--color-text-muted)" }}>
              {claim.id} · {claim.eventType.replace(/_/g, " ")} · {claim.eventId}
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Claim</p>
            <p className="text-2xl font-bold text-emerald-400">₹{claim.claimAmount.toLocaleString()}</p>
          </div>
        </div>

        {/* Processing pipeline */}
        <PipelineSteps claim={claim} />

        {/* Manual action buttons (only for pending) */}
        {claim.status === "pending" && (
          <div className="flex gap-2 mt-4 pt-3 border-t" style={{ borderColor: "var(--color-border)" }}>
            <button onClick={handleApprove} disabled={updating}
              className="flex-1 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-50 bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 border border-blue-500/30">
              {updating ? "..." : "✓ Approve"}
            </button>
            <button onClick={handleReject} disabled={updating}
              className="flex-1 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-50 bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30">
              {updating ? "..." : "✗ Reject"}
            </button>
          </div>
        )}

        {/* Toggle fraud detail */}
        <button onClick={() => setExpanded(!expanded)}
          className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          style={{ color: "var(--color-text-muted)" }}>
          <ShieldAlert className="w-3.5 h-3.5" />
          {expanded ? "Hide" : "Show"} Fraud Analysis
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        {expanded && <FraudPanel claim={claim} />}
      </div>
    </div>
  );
}

export default function Claims() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [stats, setStats]   = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const sim = useSimContext();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, s] = await Promise.all([claimsApi.list(), claimsApi.stats()]);
      setClaims(c);
      setStats(s);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (sim.lastEvent?.type === "CLAIM_PROCESSED") {
      load();
    }
  }, [sim.lastEvent, load]);

  const filtered = filter === "all" ? claims : claims.filter(c => c.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Automated Claims</h2>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            Full pipeline: detection → fraud check → decision → payment
          </p>
        </div>
        <button onClick={load} className="p-2 rounded-lg hover:bg-slate-100" style={{ color: "var(--color-text-muted)" }}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Paid",    value: stats ? `₹${stats.totalPaid.toLocaleString()}` : "—", color: "#10b981", icon: CheckCircle },
          { label: "Approved",      value: stats ? `₹${stats.totalApproved.toLocaleString()}` : "—", color: "#3b82f6", icon: DollarSign },
          { label: "Pending",       value: stats?.pending ?? "—", color: "#f59e0b", icon: Clock },
          { label: "Fraud Alerts",  value: stats?.fraudAlerts ?? "—", color: "#ef4444", icon: AlertTriangle },
        ].map(s => (
          <div key={s.label} className="rounded-xl border p-4 flex items-center gap-3"
            style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <div className="p-2 rounded-lg" style={{ backgroundColor: `${s.color}20` }}>
              <s.icon className="w-4 h-4" style={{ color: s.color }} />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>{s.label}</p>
              <p className="text-lg font-bold mt-0.5" style={{ color: "var(--color-text-primary)" }}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {["all", "paid", "approved", "pending", "rejected"].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              filter === f ? "border-blue-500/50 bg-blue-500/15 text-blue-400" : "border-transparent hover:bg-slate-100"}`}
            style={{ color: filter === f ? undefined : "var(--color-text-muted)" }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
            {f !== "all" && stats && <span className="ml-1 opacity-60">
              ({f === "paid" ? stats.paid : f === "approved" ? stats.approved : f === "pending" ? stats.pending : stats.rejected})
            </span>}
          </button>
        ))}
      </div>

      {/* Claims list */}
      <div className="space-y-3">
        {loading ? [...Array(4)].map((_, i) => (
          <div key={i} className="h-52 rounded-xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        )) : filtered.length === 0 ? (
          <div className="rounded-xl border p-12 text-center" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <CheckCircle className="w-10 h-10 mx-auto mb-3 opacity-30" style={{ color: "var(--color-text-muted)" }} />
            <p style={{ color: "var(--color-text-muted)" }}>No {filter !== "all" ? filter : ""} claims</p>
          </div>
        ) : (
          filtered.map(c => <ClaimCard key={c.id} claim={c} onStatusChange={load} />)
        )}
      </div>
    </div>
  );
}
