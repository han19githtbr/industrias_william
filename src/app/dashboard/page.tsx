"use client";

import { useMemo } from "react";
import { Radio, Gauge, Layers, Home as HomeIcon } from "lucide-react";
import { useSimulation } from "@/hooks/useSimulation";
import { SCENARIOS } from "@/lib/zones";
import GlobalBanner from "@/components/GlobalBanner";
import RiskGauge from "@/components/RiskGauge";
import TerrainMap from "@/components/TerrainMap";
import SensorCard from "@/components/SensorCard";
import ScenarioControls from "@/components/ScenarioControls";
import AlertFeed from "@/components/AlertFeed";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";
import { riskLevelOf } from "@/lib/simulation";

export default function DashboardPage() {
  const { state, error, busy, setScenario, reset } = useSimulation();

  const avgRisk = useMemo(() => {
    if (!state) return 0;
    const total = state.sensors.reduce((acc, s) => acc + s.latest.riskScore, 0);
    return total / state.sensors.length;
  }, [state]);

  const householdsAtRisk = useMemo(() => {
    if (!state) return 0;
    return state.sensors
      .filter((s) => s.latest.riskLevel === "alto" || s.latest.riskLevel === "critico")
      .reduce((acc, s) => acc + s.households, 0);
  }, [state]);

  if (!state && !error) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <div>Conectando aos sensores em tempo real…</div>
      </div>
    );
  }

  if (!state && error) {
    return (
      <div className="container">
        <div className="error-banner">
          <strong>Não foi possível conectar ao backend.</strong>
          <p style={{ marginTop: 8 }}>{error}</p>
          <p style={{ marginTop: 8 }}>
            Verifique se a variável <code>MONGODB_URI</code> está configurada — veja o <code>README.md</code>.
          </p>
        </div>
      </div>
    );
  }

  const scenarioDef = SCENARIOS.find((s) => s.id === state!.simulation.scenario)!;

  return (
    <>
      <GlobalBanner sensors={state!.sensors} />

      <div className="container">
        <div className="section-head">
          <div className="eyebrow accent">
            <Radio size={13} /> monitoramento ao vivo
          </div>
          <h2 style={{ marginTop: 10 }}>Central de monitoramento</h2>
          <p>
            Estes dados são simulados e persistidos em tempo real no MongoDB — a cada 3 segundos o motor de
            simulação avança um novo ciclo de leituras de sensores, recalcula o score de risco e dispara alertas
            quando necessário. Ajuste o cenário de chuva ao lado para ver o sistema reagir.
          </p>
        </div>

        <div className="grid-3" style={{ marginBottom: 22 }}>
          <div className="card">
            <div className="metric-label"><Layers size={12} /> cenário ativo</div>
            <div className="card-title" style={{ marginTop: 6, color: scenarioDef.color }}>
              {scenarioDef.label}
            </div>
            <div className="text-muted" style={{ fontSize: ".78rem", marginTop: 4 }}>
              {scenarioDef.description}
            </div>
          </div>
          <div className="card">
            <div className="metric-label"><HomeIcon size={12} /> famílias em zonas de risco alto/crítico</div>
            <div className="card-title" style={{ marginTop: 6 }}>{householdsAtRisk.toLocaleString("pt-BR")}</div>
            <div className="text-muted" style={{ fontSize: ".78rem", marginTop: 4 }}>
              de {state!.sensors.reduce((a, s) => a + s.households, 0).toLocaleString("pt-BR")} famílias monitoradas
            </div>
          </div>
          <div className="card">
            <div className="metric-label"><Gauge size={12} /> ciclos de simulação</div>
            <div className="card-title" style={{ marginTop: 6 }}>{state!.simulation.tickCount.toLocaleString("pt-BR")}</div>
            <div className="text-muted" style={{ fontSize: ".78rem", marginTop: 4 }}>
              1 ciclo ≈ 3s de leitura real dos sensores
            </div>
          </div>
        </div>

        <div className="two-col">
          <div className="sticky-col" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card-base">
              <div className="card-header">
                <div className="card-header-left">
                  <div className="card-icon-box"><Gauge size={18} /></div>
                  <div className="card-title">Risco agregado</div>
                </div>
              </div>
              <div className="card-body" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
                <RiskGauge value={avgRisk} level={riskLevelOf(avgRisk)} />
                <div className="grid-2" style={{ width: "100%", gap: 8 }}>
                  <SummaryPill label="Baixo" value={state!.summary.baixo} color="var(--status-info)" />
                  <SummaryPill label="Moderado" value={state!.summary.moderado} color="var(--status-warning)" />
                  <SummaryPill label="Alto" value={state!.summary.alto} color="#fb923c" />
                  <SummaryPill label="Crítico" value={state!.summary.critico} color="var(--status-danger)" />
                </div>
              </div>
            </div>

            <div className="card-base">
              <div className="card-header">
                <div className="card-title">Cenário de chuva</div>
              </div>
              <div className="card-body">
                <ScenarioControls
                  current={state!.simulation.scenario}
                  busy={busy}
                  onSelect={setScenario}
                  onReset={reset}
                />
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card-base">
              <div className="card-header">
                <div className="card-title">Mapa de sensores</div>
                <span className="text-muted" style={{ fontSize: ".76rem" }}>posições esquemáticas da encosta</span>
              </div>
              <div className="card-body">
                <TerrainMap sensors={state!.sensors} />
              </div>
            </div>

            <div className="grid-sensors">
              {state!.sensors.map((s) => (
                <SensorCard key={s.id} sensor={s} />
              ))}
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: 22, alignItems: "start" }}>
          <div className="card-base">
            <div className="card-header">
              <div className="card-title">Como os dados fluem</div>
            </div>
            <div className="card-body">
              <ArchitectureDiagram />
            </div>
          </div>

          <div className="card-base">
            <div className="card-header">
              <div className="card-title">Feed de alertas</div>
              <span className="badge badge-neutral">{state!.alerts.length} recentes</span>
            </div>
            <div className="card-body">
              <AlertFeed alerts={state!.alerts} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function SummaryPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="metric" style={{ textAlign: "center" }}>
      <div className="metric-value" style={{ color }}>{value}</div>
      <div className="metric-label" style={{ justifyContent: "center" }}>{label}</div>
    </div>
  );
}
