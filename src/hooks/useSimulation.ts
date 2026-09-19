"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StateResponse, ScenarioId } from "@/lib/types";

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

  const setScenario = useCallback(
    async (scenario: ScenarioId) => {
      setBusy(true);
      try {
        const res = await fetch("/api/scenario", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scenario }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Falha ao mudar cenário.");
        setState(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro de conexão.");
      } finally {
        setBusy(false);
      }
    },
    []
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

  return { state, error, busy, setScenario, reset, refresh: fetchState };
}
