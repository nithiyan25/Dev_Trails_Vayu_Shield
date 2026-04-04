import { useEffect, useState, useCallback } from "react";
import { eventsApi, type ParametricEvent, type ZoneRisk } from "../services/api";
import { useSimContext } from "./Root";
import { Cloud, AlertTriangle, Users, FileText, RefreshCw, Zap, MapPin, Clock } from "lucide-react";

const EVENT_META: Record<string, { icon: any; color: string; label: string }> = {
  extreme_weather:    { icon: Cloud,          color: "#3b82f6", label: "Extreme Weather" },
  flood:             { icon: AlertTriangle,   color: "#ef4444", label: "Flood" },
  curfew:            { icon: AlertTriangle,   color: "#8b5cf6", label: "Curfew" },
  traffic_disruption:{ icon: Cloud,           color: "#f97316", label: "Traffic Disruption" },
};

const SOURCE_STYLE: Record<string, string> = {
  weather_api:      "bg-blue-500/15 text-blue-400 border-blue-500/30",
  iot_sensor:       "bg-purple-500/15 text-purple-400 border-purple-500/30",
  govt_api:         "bg-red-500/15 text-red-400 border-red-500/30",
  traffic_api:      "bg-orange-500/15 text-orange-400 border-orange-500/30",
  live_simulation:  "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  manual:           "bg-slate-100 text-slate-500 border-slate-300",
};

function SeverityBar({ value }: { value: number }) {
  const color = value >= 8 ? "#ef4444" : value >= 6 ? "#f97316" : value >= 4 ? "#f59e0b" : "#10b981";
  const label = value >= 8 ? "CRITICAL" : value >= 6 ? "HIGH" : value >= 4 ? "MEDIUM" : "LOW";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-border)" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${value * 10}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-bold font-mono" style={{ color }}>{value}/10</span>
      <span className="text-xs px-1.5 py-0.5 rounded font-medium" style={{ backgroundColor: `${color}20`, color }}>{label}</span>
    </div>
  );
}

function ZoneRiskPanel({ zones }: { zones: ZoneRisk[] }) {
  return (
    <div className="rounded-xl border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
      <div className="p-4 border-b" style={{ borderColor: "var(--color-border)" }}>
        <h3 className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>Zone Risk Scores</h3>
        <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Dynamically computed from event history</p>
      </div>
      <div className="p-3 space-y-3">
        {zones.map(z => (
          <div key={z.zone} className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>{z.zone}</span>
              <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{z.totalEvents} events</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-border)" }}>
                <div className="h-full rounded-full" style={{
                  width: `${z.riskScore}%`,
                  backgroundColor: z.riskScore >= 60 ? "#ef4444" : z.riskScore >= 30 ? "#f59e0b" : "#10b981"
                }} />
              </div>
              <span className="text-xs font-mono font-bold w-6 text-right" style={{
                color: z.riskScore >= 60 ? "#ef4444" : z.riskScore >= 30 ? "#f59e0b" : "#10b981"
              }}>{z.riskScore}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Events() {
  const [events, setEvents]     = useState<ParametricEvent[]>([]);
  const [stats, setStats]       = useState<any>(null);
  const [zoneRisk, setZoneRisk] = useState<ZoneRisk[]>([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState<string>("all");
  const sim = useSimContext();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [e, s, z] = await Promise.all([eventsApi.list({ limit: 30 }), eventsApi.stats(), eventsApi.zoneRisk()]);
      setEvents(e);
      setStats(s);
      setZoneRisk(z);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Live refresh when simulation fires a new event
  useEffect(() => {
    if (sim.lastEvent?.type === "EVENT_DETECTED" || sim.lastEvent?.type === "EVENT_COMPLETE") {
      load();
    }
  }, [sim.lastEvent, load]);

  const filtered = filter === "all" ? events : events.filter(e => e.eventType === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Parametric Events</h2>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            Auto-detected disruptions — each one triggers the claims pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
          {sim.simRunning && (
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 animate-pulse font-medium">
              ● LIVE MONITORING
            </span>
          )}
          <button onClick={load} className="p-2 rounded-lg hover:bg-slate-100" style={{ color: "var(--color-text-muted)" }}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Events",      value: stats?.total ?? "—",           color: "#3b82f6", icon: Cloud },
          { label: "Critical (≥8)",     value: stats?.critical ?? "—",        color: "#ef4444", icon: AlertTriangle },
          { label: "Workers Affected",  value: stats?.affectedWorkers ?? "—", color: "#8b5cf6", icon: Users },
          { label: "Claims Triggered",  value: stats?.triggeredClaims ?? "—", color: "#10b981", icon: FileText },
        ].map(s => (
          <div key={s.label} className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>{s.label}</p>
              <s.icon className="w-4 h-4" style={{ color: s.color }} />
            </div>
            <p className="text-3xl font-bold mt-2" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Event List */}
        <div className="lg:col-span-2 space-y-3">
          {/* Filter buttons */}
          <div className="flex flex-wrap gap-2">
            {["all", "extreme_weather", "flood", "curfew", "traffic_disruption"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  filter === f ? "border-blue-500/50 bg-blue-500/15 text-blue-400" : "border-transparent hover:bg-slate-100"}`}
                style={{ color: filter === f ? undefined : "var(--color-text-muted)" }}>
                {f === "all" ? "All" : (EVENT_META[f]?.label || f)}
              </button>
            ))}
          </div>

          {loading ? [...Array(4)].map((_, i) => (
            <div key={i} className="h-36 rounded-xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          )) : filtered.map(event => {
            const meta = EVENT_META[event.eventType] || EVENT_META.extreme_weather;
            const Icon = meta.icon;
            const srcStyle = SOURCE_STYLE[event.source] || SOURCE_STYLE.manual;
            const isLive = event.source === "live_simulation";

            return (
              <div key={event.id} className={`rounded-xl border transition-shadow hover:shadow-lg hover:shadow-black/10 ${isLive ? "ring-1 ring-emerald-500/30" : ""}`}
                style={{ backgroundColor: "var(--color-surface)", borderColor: isLive ? "rgba(16,185,129,0.3)" : "var(--color-border)" }}>
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg" style={{ backgroundColor: `${meta.color}20` }}>
                        <Icon className="w-5 h-5" style={{ color: meta.color }} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>{meta.label}</p>
                          {isLive && <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">SIM</span>}
                        </div>
                        <p className="text-xs font-mono mt-0.5" style={{ color: "var(--color-text-muted)" }}>{event.id}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${srcStyle}`}>
                      {event.source.replace(/_/g, " ")}
                    </span>
                  </div>

                  <p className="text-sm mb-3 p-3 rounded-lg" style={{ backgroundColor: "var(--color-bg-base)", color: "var(--color-text-secondary)" }}>
                    {event.description}
                  </p>

                  <div className="mb-3">
                    <SeverityBar value={event.severity} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)" }}>
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                      {event.zone}
                    </div>
                    <div className="flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)" }}>
                      <Clock className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                      {new Date(event.detectedAt).toLocaleString("en-IN")}
                    </div>
                    <div className="flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)" }}>
                      <Users className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                      {event.affectedWorkers} workers affected
                    </div>
                    <div className="flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)" }}>
                      <FileText className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                      {event.triggeredClaims} claims triggered
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t rounded-lg p-2.5 text-xs"
                    style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-bg-base)", color: "var(--color-text-muted)" }}>
                    <Zap className="w-3 h-3 inline mr-1 text-blue-400" />
                    Auto-matched against active policies in geo-fence radius. Claims initiated without manual intervention.
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Zone Risk Sidebar */}
        <div className="space-y-4">
          <ZoneRiskPanel zones={zoneRisk} />
        </div>
      </div>
    </div>
  );
}
