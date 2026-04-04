import { useEffect, useState, useCallback } from "react";
import { policiesApi, workersApi, type Policy, type Worker } from "../services/api";
import { Shield, DollarSign, Calendar, MapPin, RefreshCw, Plus, X, CheckCircle } from "lucide-react";
import { useSimContext } from "./Root";

const STATUS_STYLE = {
  active:    { bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/30" },
  expired:   { bg: "bg-slate-100", text: "text-slate-500", border: "border-slate-300" },
  cancelled: { bg: "bg-red-500/15",     text: "text-red-400",     border: "border-red-500/30" },
};

function NewPolicyModal({ workers, onClose, onCreated }: { workers: Worker[]; onClose: () => void; onCreated: () => void }) {
  const [workerId, setWorkerId] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!workerId) return;
    setLoading(true);
    try {
      await policiesApi.create({ workerId, weekNumber: 12 });
      setSuccess(true);
      setTimeout(() => { onCreated(); onClose(); }, 1200);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border p-6 shadow-2xl"
        style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg" style={{ color: "var(--color-text-primary)" }}>Issue New Policy</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100" style={{ color: "var(--color-text-muted)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {success ? (
          <div className="text-center py-6">
            <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <p className="font-semibold" style={{ color: "var(--color-text-primary)" }}>Policy issued successfully!</p>
            <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>Premium calculated by dynamic pricing engine</p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--color-text-secondary)" }}>
                  Select Worker
                </label>
                <select
                  value={workerId}
                  onChange={e => setWorkerId(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  style={{ backgroundColor: "var(--color-bg-base)", borderColor: "var(--color-border)", color: "var(--color-text-primary)" }}>
                  <option value="">Choose a worker...</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>{w.name} — {w.zone} ({w.riskProfile} risk)</option>
                  ))}
                </select>
              </div>
              <div className="rounded-lg p-3 text-xs" style={{ backgroundColor: "var(--color-bg-base)", color: "var(--color-text-muted)" }}>
                Premium will be calculated dynamically based on zone risk history, worker claim history, risk profile, and seasonal factors.
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={!workerId || loading}
              className="mt-5 w-full py-2.5 rounded-lg font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed text-white"
              style={{ background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)" }}>
              {loading ? "Issuing..." : "Issue Policy"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Policies() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [summary, setSummary]   = useState<any>(null);
  const [workers, setWorkers]   = useState<Worker[]>([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter]     = useState<"all" | "active" | "expired">("all");
  const sim = useSimContext();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, s, w] = await Promise.all([policiesApi.list(), policiesApi.summary(), workersApi.list()]);
      setPolicies(p);
      setSummary(s);
      setWorkers(w);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (sim.lastEvent?.type === "EVENT_COMPLETE") load(); }, [sim.lastEvent, load]);

  const filtered = filter === "all" ? policies : policies.filter(p => p.status === filter);

  return (
    <div className="space-y-6">
      {showModal && <NewPolicyModal workers={workers} onClose={() => setShowModal(false)} onCreated={load} />}

      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Weekly Policies</h2>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>7-day parametric coverage with dynamic pricing</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="p-2 rounded-lg hover:bg-slate-100 transition-colors" style={{ color: "var(--color-text-muted)" }}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)" }}>
            <Plus className="w-4 h-4" />
            New Policy
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "Active Policies", value: summary?.active ?? "—",    icon: Shield,     color: "#10b981" },
          { label: "Weekly Premiums", value: summary ? `₹${summary.totalPremiums.toLocaleString()}` : "—", icon: DollarSign, color: "#3b82f6" },
          { label: "Total Coverage",  value: summary ? `₹${summary.totalCoverage.toLocaleString()}` : "—", icon: Shield,     color: "#8b5cf6" },
        ].map(s => (
          <div key={s.label} className="rounded-xl border p-5 flex items-center gap-4"
            style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <div className="p-2.5 rounded-lg" style={{ backgroundColor: `${s.color}20` }}>
              <s.icon className="w-5 h-5" style={{ color: s.color }} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>{s.label}</p>
              <p className="text-2xl font-bold mt-0.5" style={{ color: "var(--color-text-primary)" }}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(["all", "active", "expired"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              filter === f ? "border-blue-500/50 bg-blue-500/15 text-blue-400" : "border-transparent hover:bg-slate-100"}`}
            style={{ color: filter === f ? undefined : "var(--color-text-muted)" }}>
            {f.charAt(0).toUpperCase() + f.slice(1)} {f !== "all" && `(${policies.filter(p => p.status === f).length})`}
          </button>
        ))}
      </div>

      {/* Policy List */}
      <div className="space-y-3">
        {loading ? [...Array(4)].map((_, i) => (
          <div key={i} className="h-28 rounded-xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        )) : filtered.map(policy => {
          const st = STATUS_STYLE[policy.status] || STATUS_STYLE.expired;
          const lossRatio = ((policy.premium / policy.coverageAmount) * 100).toFixed(1);
          return (
            <div key={policy.id} className="rounded-xl border p-5 transition-shadow hover:shadow-lg hover:shadow-black/10"
              style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <p className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>{policy.workerName}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${st.bg} ${st.text} ${st.border}`}>
                      {policy.status.toUpperCase()}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Week {policy.weekNumber}
                    </span>
                  </div>
                  <p className="text-xs font-mono mt-1" style={{ color: "var(--color-text-muted)" }}>{policy.id}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Premium</p>
                  <p className="text-xl font-bold text-blue-400">₹{policy.premium}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                  <span className="truncate">{policy.zone}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  <Calendar className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                  {new Date(policy.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} –{" "}
                  {new Date(policy.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </div>
                <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  <Shield className="w-3.5 h-3.5 flex-shrink-0 text-emerald-400" />
                  <span>₹{policy.coverageAmount.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  <DollarSign className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                  Loss ratio: {lossRatio}%
                </div>
              </div>

              <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs"
                style={{ borderColor: "var(--color-border)" }}>
                <span style={{ color: "var(--color-text-muted)" }}>Covers: Weather · Flood · Curfew · Traffic</span>
                {policy.status === "active" && (
                  <span className="text-emerald-400 font-medium">✓ Auto-renewal active</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
