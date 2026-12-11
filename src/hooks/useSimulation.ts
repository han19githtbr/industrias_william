"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StateResponse, ScenarioId, RegionId, WeatherMode } from "@/lib/types";
import { HardwareTelemetryInput } from "@/lib/simulation";

const POLL_MS = 3000;

export function useSimulation() {
  const [state, setState] = useState<StateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao carregar estado.");
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro de conexão.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Falha ao carregar estado.");
        setState(data);
        setError(null);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Erro de conexão.");
      }
    };

    tick();
    timerRef.current = setInterval(tick, POLL_MS);
    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const postScenario = useCallback(async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch("/api/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao atualizar.");
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro de conexão.");
    } finally {
      setBusy(false);
    }
  }, []);

  const setScenario = useCallback(
    (scenario: ScenarioId) => postScenario({ scenario, weatherMode: "simulacao" }),
    [postScenario]
  );

  const setWeatherMode = useCallback(
    (weatherMode: WeatherMode) => postScenario({ weatherMode }),
    [postScenario]
  );

  const setRegion = useCallback(
    (regionId: RegionId) => postScenario({ regionId }),
    [postScenario]
  );

  const reset = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao reiniciar.");
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro de conexão.");
    } finally {
      setBusy(false);
    }
  }, []);

  const ackAlert = useCallback(async (alertId: string) => {
    try {
      const res = await fetch("/api/alerts/ack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId, acknowledgedBy: "Operador Central" }),
      });
      const data = await res.json();
      if (res.ok && data.alerts) {
        setState((prev) => (prev ? { ...prev, alerts: data.alerts } : prev));
      }
    } catch {
      // ignore transient error
    }
  }, []);

  const sendHardwarePacket = useCallback(async (payload: HardwareTelemetryInput) => {
    setBusy(true);
    try {
      const res = await fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao enviar pacote IoT.");
      if (data.state) setState(data.state);
      setError(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro IoT.");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const addZone = useCallback(
    async (zone: {
      name: string;
      description: string;
      households: number;
      slopeDeg: number;
      depth: number;
      cohesion: number;
      friction: number;
      soilType: string;
      evacuationPoint: string;
    }) => {
      setBusy(true);
      try {
        const res = await fetch("/api/zones", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(zone),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Erro ao adicionar zona.");
        setState(data);
        setError(null);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao criar zona.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    []
  );

  return {
    state,
    error,
    busy,
    setScenario,
    setWeatherMode,
    setRegion,
    reset,
    ackAlert,
    sendHardwarePacket,
    addZone,
    refresh: fetchState,
  };
}
