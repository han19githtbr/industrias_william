"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Radio,
  Gauge,
  Layers,
  Home as HomeIcon,
  Volume2,
  VolumeX,
  CloudRain,
  Microscope,
  Cpu,
  Activity,
  Database,
} from "lucide-react";
import { useSimulation } from "@/hooks/useSimulation";
import { SCENARIOS } from "@/lib/zones";
import { riskLevelOf } from "@/lib/simulation";
import GlobalBanner from "@/components/GlobalBanner";
import RiskGauge from "@/components/RiskGauge";
import TerrainMap from "@/components/TerrainMap";
import SensorCard from "@/components/SensorCard";
import ScenarioControls from "@/components/ScenarioControls";
import AlertFeed from "@/components/AlertFeed";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";
import ZoneInspector from "@/components/ZoneInspector";
import Forecast24hPanel from "@/components/Forecast24hPanel";
import SoilStudyLab from "@/components/SoilStudyLab";
import HardwareAndAlertsPanel from "@/components/HardwareAndAlertsPanel";
import AnimatedNumber from "@/components/AnimatedNumber";

type DashboardTab = "live" | "forecast" | "study" | "hardware";

function playEmergencyPulse() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(920, ctx.currentTime + 0.18);
    osc.frequency.exponentialRampToValueAtTime(640, ctx.currentTime + 0.36);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.44);
  } catch {
    // ignore audio block
  }
}

export default function DashboardPage() {
  const {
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
    refresh,
  } = useSimulation();

  const [tab, setTab] = useState<DashboardTab>("live");
  const [selectedSensorId, setSelectedSensorId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const lastCritAlertIdRef = useRef<string | null>(null);

  // Toca pulso sonoro quando chega um novo alerta crítico e o áudio está habilitado
  useEffect(() => {
    if (!soundEnabled || !state?.alerts?.length) return;
    const newestCrit = state.alerts.find((a) => a.level === "critico" || a.kind === "evento-confirmado");
    if (newestCrit && newestCrit.id !== lastCritAlertIdRef.current) {
      lastCritAlertIdRef.current = newestCrit.id;
      playEmergencyPulse();
    }
  }, [soundEnabled, state?.alerts]);

  const avgRisk = useMemo(() => {
    if (!state || !state.sensors.length) return 0;
    const total = state.sensors.reduce((acc, s) => acc + s.latest.riskScore, 0);
    return total / state.sensors.length;
  }, [state]);

  const minFs = useMemo(() => {
    if (!state || !state.sensors.length) return { fs: 0, name: "" };
    const s = state.sensors.reduce((a, b) => (b.latest.fs < a.latest.fs ? b : a));
    return { fs: s.latest.fs, name: s.name };
  }, [state]);

  const householdsAtRisk = useMemo(() => {
    if (!state) return 0;
    return state.sensors
      .filter((s) => s.latest.riskLevel === "alto" || s.latest.riskLevel === "critico")
      .reduce((acc, s) => acc + s.households, 0);
  }, [state]);

  const maxIntensity = useMemo(() => {
    if (!state || !state.sensors.length) return 0;
    return Math.max(...state.sensors.map((s) => s.latest.intensity));
  }, [state]);

  const selectedSensor = useMemo(() => {
    if (!state || !selectedSensorId) return null;
    return state.sensors.find((s) => s.id === selectedSensorId) ?? null;
  }, [state, selectedSensorId]);

  if (!state && !error) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <div>Conectando à rede de sensores e dados meteorológicos…</div>
      </div>
    );
  }

  if (!state && error) {
    return (
      <div className="container">
        <div className="error-banner">
          <strong>Não foi possível conectar ao backend.</strong>
          <p style={{ marginTop: 8 }}>{error}</p>
        </div>
      </div>
    );
  }

  const s = state!;
  const scenarioDef = SCENARIOS.find((sc) => sc.id === s.simulation.scenario) ?? SCENARIOS[0];
  const hasCritical = s.summary.critico > 0 || s.summary.eventosConfirmados > 0;

  return (
    <>
      <GlobalBanner sensors={s.sensors} />

      <div className="container">
        {/* Barra de telemetria superior */}
        <div className="dash-topbar">
          <div>
            <div className="eyebrow accent">
              <Radio size={13} /> central de monitoramento · {s.region.name}
            </div>
            <h2 style={{ marginTop: 6 }}>Predição e Alerta de Deslizamentos</h2>
          </div>

          <div className="dash-status-pills">
            <span className="badge badge-info">
              <CloudRain size={12} /> {s.weather.current.precipitationMmH.toFixed(1)} mm/h · {s.weather.current.temperatureC.toFixed(0)}°C
            </span>
            <span className={`badge ${s.storageMode === "mongodb" ? "badge-success" : "badge-neutral"}`}>
              <Database size={12} /> {s.storageMode === "mongodb" ? "MongoDB Atlas" : "Persistência Local"}
            </span>
            <button
              type="button"
              className={`pill ${soundEnabled ? "active" : ""}`}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playEmergencyPulse();
              }}
              title="Ativar ou silenciar sirene sonora no navegador"
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {soundEnabled ? "Sirene armada" : "Sirene muda"}
            </button>
          </div>
        </div>

        {/* Navegação de módulos do sistema */}
        <div className="dash-tabs" role="tablist" aria-label="Módulos da central">
          <button
            role="tab"
            aria-selected={tab === "live"}
            className={`dash-tab ${tab === "live" ? "active" : ""}`}
            onClick={() => setTab("live")}
          >
            <Activity size={15} /> Monitoramento ao vivo
          </button>
          <button
            role="tab"
            aria-selected={tab === "forecast"}
            className={`dash-tab ${tab === "forecast" ? "active" : ""}`}
            onClick={() => setTab("forecast")}
          >
            <CloudRain size={15} /> Previsão 24h &amp; Hidrologia
          </button>
          <button
            role="tab"
            aria-selected={tab === "study"}
            className={`dash-tab ${tab === "study" ? "active" : ""}`}
            onClick={() => setTab("study")}
          >
            <Microscope size={15} /> Estudo de Solo (B2B)
          </button>
          <button
            role="tab"
            aria-selected={tab === "hardware"}
            className={`dash-tab ${tab === "hardware" ? "active" : ""}`}
            onClick={() => setTab("hardware")}
          >
            <Cpu size={15} /> Hardware ESP32 &amp; Avisos
            {s.subscribersCount > 0 && <span className="tab-count">{s.subscribersCount}</span>}
          </button>
        </div>

        {tab === "live" && (
          <div className="tab-panel">
            <div className="grid-3" style={{ marginBottom: 22 }}>
              <div className="card">
                <div className="metric-label"><Layers size={12} /> modo / cenário ativo</div>
                <div
                  className="card-title"
                  style={{
                    marginTop: 6,
                    color: s.simulation.weatherMode === "real" ? "var(--status-info)" : scenarioDef.color,
                  }}
                >
                  {s.simulation.weatherMode === "real"
                    ? `Clima Real (${s.weather.current.precipitationMmH.toFixed(1)} mm/h)`
                    : scenarioDef.label}
                </div>
                <div className="text-muted" style={{ fontSize: ".78rem", marginTop: 4 }}>
                  {s.simulation.weatherMode === "real"
                    ? `${s.weather.current.weatherLabel} em ${s.region.city}/${s.region.state}`
                    : scenarioDef.description}
                </div>
              </div>

              <div className="card">
                <div className="metric-label"><HomeIcon size={12} /> famílias em zonas alto/crítico</div>
                <div className="card-title" style={{ marginTop: 6 }}>
                  <AnimatedNumber value={householdsAtRisk} decimals={0} />
                </div>
                <div className="text-muted" style={{ fontSize: ".78rem", marginTop: 4 }}>
                  de {s.sensors.reduce((a, z) => a + z.households, 0).toLocaleString("pt-BR")} famílias + {s.subscribersCount} cadastros ativos
                </div>
              </div>

              <div className="card">
                <div className="metric-label"><Gauge size={12} /> menor fator de segurança (FS)</div>
                <div
                  className="card-title"
                  style={{
                    marginTop: 6,
                    color: minFs.fs < 1 ? "var(--status-danger)" : minFs.fs < 1.3 ? "var(--status-warning)" : "var(--status-success)",
                  }}
                >
                  <AnimatedNumber value={minFs.fs} decimals={2} />{" "}
                  <span className="text-muted" style={{ fontSize: ".8rem", fontWeight: 500 }}>{minFs.name}</span>
                </div>
                <div className="text-muted" style={{ fontSize: ".78rem", marginTop: 4 }}>
                  FS &lt; 1 = ruptura · ciclo {s.simulation.tickCount.toLocaleString("pt-BR")} ({s.summary.hardwareOnline} nó(s) ESP32 real)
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
                      <SummaryPill label="Baixo" value={s.summary.baixo} color="var(--status-info)" />
                      <SummaryPill label="Moderado" value={s.summary.moderado} color="var(--status-warning)" />
                      <SummaryPill label="Alto" value={s.summary.alto} color="#fb923c" />
                      <SummaryPill label="Crítico" value={s.summary.critico} color="var(--status-danger)" />
                    </div>
                  </div>
                </div>

                <div className="card-base">
                  <div className="card-header">
                    <div className="card-title">Controle climático &amp; região</div>
                  </div>
                  <div className="card-body">
                    <ScenarioControls
                      current={s.simulation.scenario}
                      weatherMode={s.simulation.weatherMode}
                      regionId={s.simulation.regionId}
                      weather={s.weather}
                      busy={busy}
                      onSelect={setScenario}
                      onWeatherMode={setWeatherMode}
                      onRegionChange={(r) => {
                        setSelectedSensorId(null);
                        setRegion(r);
                      }}
                      onReset={reset}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div className="card-base">
                  <div className="card-header">
                    <div>
                      <div className="card-title">Mapa topográfico de risco — {s.region.name}</div>
                      <span className="text-muted" style={{ fontSize: ".75rem" }}>
                        clique em qualquer pino ou card para abrir o perfil geotécnico e rota de evacuação
                      </span>
                    </div>
                    <span className="badge badge-neutral">{s.region.elevationRange}</span>
                  </div>
                  <div className="card-body">
                    <TerrainMap
                      sensors={s.sensors}
                      safePoints={s.region.safePoints}
                      selectedId={selectedSensorId}
                      rainIntensity={maxIntensity}
                      onSelect={(id) => setSelectedSensorId((cur) => (cur === id ? null : id))}
                    />
                  </div>
                </div>

                {selectedSensor && (
                  <ZoneInspector
                    sensor={selectedSensor}
                    busy={busy}
                    onClose={() => setSelectedSensorId(null)}
                    onSendPacket={sendHardwarePacket}
                  />
                )}

                <div className="grid-sensors">
                  {s.sensors.map((sensor) => (
                    <SensorCard
                      key={sensor.id}
                      sensor={sensor}
                      selected={selectedSensorId === sensor.id}
                      onSelect={(id) => setSelectedSensorId((cur) => (cur === id ? null : id))}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid-2" style={{ marginTop: 22, alignItems: "start" }}>
              <div className="card-base">
                <div className="card-header">
                  <div className="card-title">Pipeline em tempo real</div>
                  <span className={`badge ${hasCritical ? "badge-danger" : "badge-success"}`}>
                    <span className="badge-dot" /> {hasCritical ? "alerta ativo" : "fluxo nominal"}
                  </span>
                </div>
                <div className="card-body">
                  <ArchitectureDiagram alertActive={hasCritical} />
                </div>
              </div>

              <div className="card-base">
                <div className="card-header">
                  <div className="card-title">Feed de alertas &amp; despacho</div>
                  <span className="badge badge-neutral">{s.alerts.length} recentes</span>
                </div>
                <div className="card-body">
                  <AlertFeed alerts={s.alerts} onAcknowledge={ackAlert} />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "forecast" && (
          <div className="tab-panel">
            <Forecast24hPanel sensors={s.sensors} weather={s.weather} region={s.region} />
          </div>
        )}

        {tab === "study" && (
          <div className="tab-panel">
            <SoilStudyLab sensors={s.sensors} busy={busy} onDeployZone={addZone} />
          </div>
        )}

        {tab === "hardware" && (
          <div className="tab-panel">
            <HardwareAndAlertsPanel
              sensors={s.sensors}
              alertConfig={s.alertConfig}
              busy={busy}
              onSendPacket={sendHardwarePacket}
              onRefresh={refresh}
            />
          </div>
        )}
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
