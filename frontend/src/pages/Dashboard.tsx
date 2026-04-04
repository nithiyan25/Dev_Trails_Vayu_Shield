import { useEffect, useState, useCallback } from "react";
import { workersApi, policiesApi, eventsApi, claimsApi, type ZoneRisk } from "../services/api";
import { useSimContext } from "./Root";
import { Users, FileText, Cloud, DollarSign, TrendingUp, AlertTriangle, Zap, CheckCircle, Clock, XCircle, ShieldAlert, Activity } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const RISK_COLORS = { low: "#10b981", medium: "#f59e0b", high: "#ef4444" };
const EVENT_COLOR: Record<string, string> = {
  extreme_weather: "#3b82f6", flood: "#ef4444",
  curfew: "#8b5cf6", traffic_disruption: "#f97316",
};

function StatCard({ title, value, icon: Icon, color, sub }: any) {
  return (
    <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: "var(--color-text-muted)" }}>{title}</p>
          <p className="text-3xl font-bold" style={{ color: "var(--color-text-primary)" }}>{value}</p>
          {sub && <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-lg`} style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
    </div>
  );
}

function LiveFeed() {
  const sim = useSimContext();

  const getLogStyle = (type: string) => {
    if (type === "CLAIM_PROCESSED") {
      return "border-l-2 border-blue-500 pl-3";
    }
    if (type === "PAYMENT_SENT") return "border-l-2 border-emerald-500 pl-3";
    if (type === "EVENT_DETECTED") return "border-l-2 border-orange-500 pl-3";
    if (type === "FRAUD_CHECK_RUNNING") return "border-l-2 border-yellow-500 pl-3";
    return "border-l-2 border-slate-300 pl-3";
  };

  const getLogIcon = (type: string) => {
    if (type === "PAYMENT_SENT") return <CheckCircle className="w-3 h-3 text-emerald-400 flex-shrink-0 mt-0.5" />;
    if (type === "EVENT_DETECTED") return <Cloud className="w-3 h-3 text-orange-400 flex-shrink-0 mt-0.5" />;
    if (type === "FRAUD_CHECK_RUNNING") return <ShieldAlert className="w-3 h-3 text-yellow-400 flex-shrink-0 mt-0.5" />;
    if (type === "CLAIM_PROCESSED") return <Activity className="w-3 h-3 text-blue-400 flex-shrink-0 mt-0.5" />;
    return <Zap className="w-3 h-3 text-slate-400 flex-shrink-0 mt-0.5" />;
  };

  const getLogText = (entry: any) => {
    const e = entry.event;
    switch (e.type) {
      case "CONNECTED": return `Engine connected · ${e.message}`;
      case "SIMULATION_STARTED": return `🚀 Simulation activated — monitoring all zones`;
      case "SIMULATION_STOPPED": return `⏹ Simulation paused`;
      case "EVENT_DETECTED": return `⚡ ${e.event.event_type.replace(/_/g,' ')} detected in ${e.event.zone} · Severity ${e.event.severity}/10`;
      case "POLICIES_MATCHED": return `📋 ${e.message}`;
      case "NO_POLICIES_AFFECTED": return `ℹ ${e.message}`;
      case "FRAUD_CHECK_RUNNING": return `🔍 Running fraud check for ${e.workerName}...`;
      case "CLAIM_PROCESSED": {
        const icons = { paid: "✅", approved: "🔵", rejected: "❌", pending: "⏳" };
        return `${icons[e.claim.status as keyof typeof icons] || "•"} ${e.claim.workerName} · ₹${e.claim.amount.toLocaleString()} · Score: ${e.claim.fraudScore}/100 · ${e.claim.status.toUpperCase()}`;
      }
      case "PAYMENT_SENT": return `💸 Payment sent to ${e.workerName} · ₹${e.amount.toLocaleString()}`;
      case "EVENT_COMPLETE": return `✔ ${e.message}`;
      default: return JSON.stringify(e);
    }
  };

  return (
    <div className="rounded-xl border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
      <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "var(--color-border)" }}>
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-blue-400" />
          <h3 className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>Live Event Feed</h3>
          {sim.simRunning && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 animate-pulse">LIVE</span>
          )}
        </div>
        <button onClick={sim.clearLog} className="text-xs" style={{ color: "var(--color-text-muted)" }}>Clear</button>
      </div>
      <div className="h-64 overflow-y-auto p-3 space-y-2 font-mono">
        {sim.log.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <Zap className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: "var(--color-text-muted)" }} />
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                {sim.connected ? "Press Start Simulation to begin the live demo" : "Connecting to backend..."}
              </p>
            </div>
          </div>
        ) : sim.log.map((entry) => (
          <div key={entry.id} className={`${getLogStyle(entry.event.type)} flex items-start gap-2`}>
            {getLogIcon(entry.event.type)}
            <div className="flex-1 min-w-0">
              <p className="text-xs leading-relaxed break-words" style={{ color: "var(--color-text-secondary)" }}>
                {getLogText(entry)}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                {entry.timestamp.toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [workers, setWorkers]   = useState<any[]>([]);
  const [polSummary, setPolSummary] = useState<any>(null);
  const [eventStats, setEventStats] = useState<any>(null);
  const [claimStats, setClaimStats] = useState<any>(null);
  const [zoneRisk, setZoneRisk] = useState<ZoneRisk[]>([]);
  const [loading, setLoading]   = useState(true);
  const sim = useSimContext();

  const load = useCallback(async () => {
    try {
      const [w, ps, es, cs, zr] = await Promise.all([
        workersApi.list(),
        policiesApi.summary(),
        eventsApi.stats(),
        claimsApi.stats(),
        eventsApi.zoneRisk(),
      ]);
      setWorkers(w);
      setPolSummary(ps);
      setEventStats(es);
      setClaimStats(cs);
      setZoneRisk(zr);
    } catch (e) {
      console.error("Dashboard load error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Refresh stats when sim fires a claim
  useEffect(() => {
    if (sim.lastEvent?.type === "EVENT_COMPLETE") {
      load();
    }
  }, [sim.lastEvent, load]);

  const riskDist = ["low", "medium", "high"].map(r => ({
    name: r.charAt(0).toUpperCase() + r.slice(1),
    value: workers.filter(w => w.riskProfile === r).length,
    color: RISK_COLORS[r as keyof typeof RISK_COLORS],
  }));

  const eventByType = eventStats?.byType?.map((b: any) => ({
    name: b.event_type.replace(/_/g, " "),
    value: b.cnt,
    fill: EVENT_COLOR[b.event_type] || "#6b7280",
  })) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Platform Overview</h2>
        <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
          Real-time analytics · Week 11 (Mar 17–23, 2026)
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Workers"  value={workers.filter(w => w.activePolicies > 0).length} icon={Users}      color="#3b82f6" sub={`${workers.length} total registered`} />
        <StatCard title="Active Policies" value={polSummary?.active ?? "—"}         icon={FileText}    color="#10b981" sub={`₹${(polSummary?.totalPremiums || 0).toLocaleString()} premiums`} />
        <StatCard title="Events Detected" value={eventStats?.total ?? "—"}          icon={Cloud}       color="#f97316" sub={`${eventStats?.critical ?? 0} critical`} />
        <StatCard title="Fraud Alerts"    value={claimStats?.fraudAlerts ?? "—"}    icon={AlertTriangle} color="#ef4444" sub={`${claimStats?.pending ?? 0} pending review`} />
      </div>

      {/* Financial Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/15"><TrendingUp className="w-5 h-5 text-emerald-400" /></div>
            <div>
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>Total Paid Out</p>
              <p className="text-2xl font-bold text-emerald-400">₹{(claimStats?.totalPaid || 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/15"><CheckCircle className="w-5 h-5 text-blue-400" /></div>
            <div>
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>Approved Claims</p>
              <p className="text-2xl font-bold text-blue-400">₹{(claimStats?.totalApproved || 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-yellow-500/15"><Clock className="w-5 h-5 text-yellow-400" /></div>
            <div>
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>Pending Review</p>
              <p className="text-2xl font-bold text-yellow-400">{claimStats?.pending ?? 0} claims</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts + Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Risk Distribution */}
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: "var(--color-text-primary)" }}>Worker Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={riskDist} cx="50%" cy="50%" outerRadius={70} dataKey="value"
                label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                {riskDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Events by type */}
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: "var(--color-text-primary)" }}>Events by Type</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={eventByType} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} />
              <Tooltip />
              <Bar dataKey="value" name="Events">
                {eventByType.map((entry: any, i: number) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Zone Risk Table + Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Zone Risk */}
        <div className="rounded-xl border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <div className="p-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <h3 className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>Zone Risk Intelligence</h3>
          </div>
          <div className="p-3 space-y-2">
            {zoneRisk.slice(0, 6).map((z) => (
              <div key={z.zone} className="flex items-center gap-3 p-2 rounded-lg" style={{ backgroundColor: "var(--color-bg-base)" }}>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate" style={{ color: "var(--color-text-primary)" }}>{z.zone}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-border)" }}>
                      <div className="h-full rounded-full transition-all" style={{
                        width: `${z.riskScore}%`,
                        backgroundColor: z.riskScore >= 60 ? "#ef4444" : z.riskScore >= 30 ? "#f59e0b" : "#10b981"
                      }} />
                    </div>
                    <span className="text-xs font-mono font-bold" style={{
                      color: z.riskScore >= 60 ? "#ef4444" : z.riskScore >= 30 ? "#f59e0b" : "#10b981"
                    }}>{z.riskScore}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>₹{z.basePremium}/wk</p>
                  <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{z.totalEvents} events</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Feed */}
        <LiveFeed />
      </div>
    </div>
  );
}
