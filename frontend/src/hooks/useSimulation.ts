import { useEffect, useRef, useState, useCallback } from "react";

export type SimEvent =
  | { type: "CONNECTED"; simulationRunning: boolean; message: string }
  | { type: "SIMULATION_STARTED" | "SIMULATION_STOPPED"; message: string }
  | { type: "EVENT_DETECTED"; event: { id: string; event_type: string; zone: string; severity: number; description: string; detected_at: string } }
  | { type: "POLICIES_MATCHED"; count: number; zone: string; message: string }
  | { type: "NO_POLICIES_AFFECTED"; message: string }
  | { type: "FRAUD_CHECK_RUNNING"; workerId: string; workerName: string }
  | { type: "CLAIM_PROCESSED"; claim: { id: string; workerName: string; workerId: string; amount: number; status: string; fraudScore: number; gpsAnomaly: boolean; fraudReasons: string[]; action: string; eventType: string; zone: string } }
  | { type: "PAYMENT_SENT"; workerName: string; amount: number }
  | { type: "EVENT_COMPLETE"; eventId: string; totalClaims: number; zone: string; message: string };

export interface LiveLogEntry {
  id: string;
  timestamp: Date;
  event: SimEvent;
}

export function useSimulationWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [simRunning, setSimRunning] = useState(false);
  const [log, setLog] = useState<LiveLogEntry[]>([]);
  const [lastEvent, setLastEvent] = useState<SimEvent | null>(null);

  const addLog = useCallback((event: SimEvent) => {
    const entry: LiveLogEntry = { id: `${Date.now()}-${Math.random()}`, timestamp: new Date(), event };
    setLog(prev => [entry, ...prev].slice(0, 100)); // Keep last 100
    setLastEvent(event);
  }, []);

  useEffect(() => {
    const connect = () => {
      const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";
      const wsUrl = baseUrl.replace(/^http/, "ws");
      const socket = new WebSocket(wsUrl);
      ws.current = socket;

      socket.onopen = () => { setConnected(true); };

      socket.onmessage = (e) => {
        try {
          const data: SimEvent = JSON.parse(e.data);
          if (data.type === "CONNECTED") setSimRunning(data.simulationRunning);
          if (data.type === "SIMULATION_STARTED") setSimRunning(true);
          if (data.type === "SIMULATION_STOPPED") setSimRunning(false);
          addLog(data);
        } catch {}
      };

      socket.onclose = () => {
        setConnected(false);
        setSimRunning(false);
        // Reconnect after 3s
        setTimeout(connect, 3000);
      };

      socket.onerror = () => { socket.close(); };
    };

    connect();
    return () => { ws.current?.close(); };
  }, [addLog]);

  const startSimulation = useCallback(() => {
    ws.current?.send(JSON.stringify({ type: "START_SIMULATION" }));
  }, []);

  const stopSimulation = useCallback(() => {
    ws.current?.send(JSON.stringify({ type: "STOP_SIMULATION" }));
  }, []);

  const clearLog = useCallback(() => setLog([]), []);

  return { connected, simRunning, log, lastEvent, startSimulation, stopSimulation, clearLog };
}
