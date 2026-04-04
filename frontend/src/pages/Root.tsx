import { Outlet, NavLink } from "react-router";
import { LayoutDashboard, Users, FileText, Cloud, DollarSign, Zap, Circle } from "lucide-react";
import { useSimulationWebSocket } from "../hooks/useSimulation";
import { createContext, useContext } from "react";

export const SimContext = createContext<ReturnType<typeof useSimulationWebSocket> | null>(null);
export const useSimContext = () => useContext(SimContext)!;

export default function Root() {
  const sim = useSimulationWebSocket();

  const navItems = [
    { path: "/",          label: "Dashboard",  icon: LayoutDashboard, exact: true },
    { path: "/workers",   label: "Workers",    icon: Users },
    { path: "/policies",  label: "Policies",   icon: FileText },
    { path: "/events",    label: "Events",     icon: Cloud },
    { path: "/claims",    label: "Claims",     icon: DollarSign },
  ];

  return (
    <SimContext.Provider value={sim}>
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--color-bg-base)", color: "var(--color-text-primary)" }}>
        <header className="border-b px-6 py-3 flex items-center justify-between sticky top-0 z-50"
          style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)" }}>
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-wide" style={{ color: "var(--color-text-primary)" }}>VAYU SHIELD</h1>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Parametric Insurance · Gig Worker Protection</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
              sim.simRunning ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10"
              : sim.connected ? "border-blue-500/40 text-blue-400 bg-blue-500/10"
              : "border-slate-300 text-slate-500 bg-slate-100"}`}>
              <Circle className={`w-2 h-2 fill-current ${sim.simRunning ? "animate-pulse" : ""}`} />
              {sim.simRunning ? "SIMULATION LIVE" : sim.connected ? "ENGINE READY" : "CONNECTING..."}
            </div>
            <div className="text-right hidden md:block">
              <p className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>Guidewire DEVTrails 2026</p>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Week 11 · Mar 17–23</p>
            </div>
          </div>
        </header>

        <div className="flex flex-1">
          <nav className="w-56 border-r p-3 flex flex-col gap-1 sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto"
            style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.path} to={item.path} end={item.exact}
                  className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${isActive ? "text-white" : "hover:bg-slate-100/80"}`}
                  style={({ isActive }) => isActive
                    ? { background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)", color: "white" }
                    : { color: "var(--color-text-secondary)" }}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
            <div className="mt-auto pt-4 border-t" style={{ borderColor: "var(--color-border)" }}>
              <p className="text-xs px-3 mb-2 font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Live Engine</p>
              <button
                onClick={sim.simRunning ? sim.stopSimulation : sim.startSimulation}
                disabled={!sim.connected}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                  sim.simRunning ? "bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30"
                  : "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30"}`}>
                <Zap className={`w-4 h-4 ${sim.simRunning ? "animate-pulse" : ""}`} />
                {sim.simRunning ? "Stop Simulation" : "Start Simulation"}
              </button>
            </div>
          </nav>

          <main className="flex-1 p-6 overflow-auto" style={{ backgroundColor: "var(--color-bg-base)" }}>
            <Outlet />
          </main>
        </div>
      </div>
    </SimContext.Provider>
  );
}
