import { useEffect, useState, useCallback } from "react";
import { workersApi, type Worker, type PricingResult } from "../services/api";
import { MapPin, Phone, Calendar, Shield, TrendingUp, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";

const RISK_COLORS = {
  low:    { bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/30", dot: "#10b981" },
  medium: { bg: "bg-yellow-500/15",  text: "text-yellow-400",  border: "border-yellow-500/30",  dot: "#f59e0b" },
  high:   { bg: "bg-red-500/15",     text: "text-red-400",     border: "border-red-500/30",     dot: "#ef4444" },
};

function PricingBreakdown({ workerId }: { workerId: string }) {
  const [pricing, setPricing] = useState<PricingResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    workersApi.pricing(workerId)
      .then(setPricing)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [workerId]);

  if (loading) return (
    <div className="mt-3 pt-3 border-t flex items-center gap-2" style={{ borderColor: "var(--color-border)" }}>
      <div className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Calculating premium...</span>
    </div>
  );

  if (!pricing) return null;

  return (
    <div className="mt-3 pt-3 border-t space-y-2" style={{ borderColor: "var(--color-border)" }}>
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
        Dynamic Pricing Breakdown
      </p>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--color-text-muted)" }}>Base premium</span>
          <span style={{ color: "var(--color-text-secondary)" }}>₹{pricing.basePremium}</span>
        </div>
        {pricing.factors.map((f) => (
          <div key={f.name} className="flex justify-between text-xs">
            <span style={{ color: "var(--color-text-muted)" }}>{f.name} <span className="opacity-60">({f.value})</span></span>
            <span className={f.multiplier > 1 ? "text-orange-400" : "text-emerald-400"}>
              ×{f.multiplier.toFixed(2)}
            </span>
          </div>
        ))}
        <div className="flex justify-between text-xs font-bold pt-1 border-t" style={{ borderColor: "var(--color-border)" }}>
          <span style={{ color: "var(--color-text-primary)" }}>Weekly Premium</span>
          <span className="text-blue-400">₹{pricing.finalPremium}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--color-text-muted)" }}>Coverage amount</span>
          <span className="text-emerald-400">₹{pricing.coverageAmount.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

function WorkerCard({ worker }: { worker: Worker }) {
  const [expanded, setExpanded] = useState(false);
  const risk = RISK_COLORS[worker.riskProfile] || RISK_COLORS.medium;

  return (
    <div className="rounded-xl border transition-shadow hover:shadow-lg hover:shadow-black/10"
      style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white"
              style={{ background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)" }}>
              {worker.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>{worker.name}</p>
              <p className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>{worker.id}</p>
            </div>
          </div>
          <span className={`text-xs px-2 py-1 rounded-full border font-medium ${risk.bg} ${risk.text} ${risk.border}`}>
            {worker.riskProfile.toUpperCase()}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
            <Phone className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
            {worker.phone}
          </div>
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
            {worker.zone}
          </div>
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
            <Calendar className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
            Joined {new Date(worker.joinedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t grid grid-cols-3 gap-3 text-center"
          style={{ borderColor: "var(--color-border)" }}>
          <div>
            <p className="text-lg font-bold text-blue-400">{worker.activePolicies}</p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Policies</p>
          </div>
          <div>
            <p className="text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>{worker.totalClaims}</p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Claims</p>
          </div>
          <div>
            <p className="text-lg font-bold text-emerald-400">Active</p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>GPS</p>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs py-2 rounded-lg transition-colors hover:bg-slate-100"
          style={{ color: "var(--color-text-muted)" }}>
          <TrendingUp className="w-3.5 h-3.5" />
          {expanded ? "Hide" : "Show"} Pricing Breakdown
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        {expanded && <PricingBreakdown workerId={worker.id} />}
      </div>
    </div>
  );
}

export default function Workers() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "low" | "medium" | "high">("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setWorkers(await workersApi.list());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === "all" ? workers : workers.filter(w => w.riskProfile === filter);
  const stats = {
    total:   workers.length,
    covered: workers.filter(w => w.activePolicies > 0).length,
    high:    workers.filter(w => w.riskProfile === "high").length,
    claims:  workers.reduce((s, w) => s + w.totalClaims, 0),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Registered Workers</h2>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            Q-Commerce delivery partners enrolled in VayuShield
          </p>
        </div>
        <button onClick={load} className="p-2 rounded-lg transition-colors hover:bg-slate-100" style={{ color: "var(--color-text-muted)" }}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Workers",    value: stats.total,   color: "text-blue-400" },
          { label: "Active Coverage",  value: stats.covered, color: "text-emerald-400" },
          { label: "High Risk",        value: stats.high,    color: "text-red-400" },
          { label: "Total Claims",     value: stats.claims,  color: "text-yellow-400" },
        ].map(s => (
          <div key={s.label} className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(["all", "low", "medium", "high"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              filter === f ? "border-blue-500/50 bg-blue-500/15 text-blue-400" : "border-transparent hover:bg-slate-100"
            }`}
            style={{ color: filter === f ? undefined : "var(--color-text-muted)" }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 rounded-xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(w => <WorkerCard key={w.id} worker={w} />)}
        </div>
      )}
    </div>
  );
}
