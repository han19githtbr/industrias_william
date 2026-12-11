"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { CloudRain, TrendingUp, AlertTriangle } from "lucide-react";
import { RegionDef, SensorState, WeatherSnapshot } from "@/lib/types";
import { projectZone24h } from "@/lib/science";
import ThresholdChart from "./ThresholdChart";

export default function Forecast24hPanel({
  sensors,
  weather,
  region,
}: {
  sensors: SensorState[];
  weather: WeatherSnapshot;
  region: Omit<RegionDef, "zones">;
}) {
  const [selectedId, setSelectedId] = useState<string>(sensors[0]?.id ?? "z1");
  const [multiplier, setMultiplier] = useState<number>(1);

  const selectedSensor = useMemo(
    () => sensors.find((s) => s.id === selectedId) ?? sensors[0],
    [sensors, selectedId]
  );

  const projection = useMemo(() => {
    if (!selectedSensor) return [];
    return projectZone24h(selectedSensor, weather.hourly24h, multiplier).map((p) => ({
      ...p,
      hora: new Date(p.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    }));
  }, [selectedSensor, weather.hourly24h, multiplier]);

  const totalRain24h = useMemo(
    () => projection.reduce((acc, p) => acc + p.precipitationMmH, 0),
    [projection]
  );

  const peakRisk = useMemo(
    () => projection.reduce((m, p) => Math.max(m, p.riskScore), 0),
    [projection]
  );

  const minProjectedFs = useMemo(
    () => projection.reduce((m, p) => Math.min(m, p.fs), 9.9),
    [projection]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card-base">
        <div className="card-header" style={{ flexWrap: "wrap" }}>
          <div className="card-header-left">
            <div className="card-icon-box"><CloudRain size={18} /></div>
            <div>
              <div className="card-title">Projeção preditiva de 24 horas · {region.name}</div>
              <div className="text-muted" style={{ fontSize: ".76rem" }}>
                Previsão horária real via {weather.source === "open-meteo" ? "Open-Meteo API" : "modelo de contingência"} acoplada ao modelo geotécnico
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <select
              className="input-select"
              value={selectedSensor?.id ?? ""}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label="Selecionar zona para previsão"
            >
              {sensors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (β {s.slopeDeg}°)
                </option>
              ))}
            </select>

            {[
              { v: 1, label: "1× Real" },
              { v: 2, label: "2× Chuva" },
              { v: 4, label: "4× Temporal" },
            ].map((m) => (
              <button
                key={m.v}
                className={`pill ${multiplier === m.v ? "active" : ""}`}
                onClick={() => setMultiplier(m.v)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card-body">
          <div className="grid-3" style={{ marginBottom: 18 }}>
            <div className="metric">
              <div className="metric-label">chuva acumulada prevista (24h)</div>
              <div className="metric-value">{totalRain24h.toFixed(1)} mm</div>
              <div className="text-muted" style={{ fontSize: ".72rem", marginTop: 2 }}>
                limiar histórico crítico da região: {region.historicalCriticalRain24hMm} mm/24h
              </div>
            </div>
            <div className="metric">
              <div className="metric-label">pico de risco projetado</div>
              <div
                className="metric-value"
                style={{ color: peakRisk >= 78 ? "var(--status-danger)" : peakRisk >= 55 ? "var(--status-warning)" : "var(--status-info)" }}
              >
                {peakRisk} / 100
              </div>
              <div className="text-muted" style={{ fontSize: ".72rem", marginTop: 2 }}>
                zona analisada: {selectedSensor?.name}
              </div>
            </div>
            <div className="metric">
              <div className="metric-label">menor FS projetado (24h)</div>
              <div
                className="metric-value"
                style={{ color: minProjectedFs < 1 ? "var(--status-danger)" : minProjectedFs < 1.3 ? "var(--status-warning)" : "var(--status-success)" }}
              >
                {minProjectedFs.toFixed(2)}
              </div>
              <div className="text-muted" style={{ fontSize: ".72rem", marginTop: 2 }}>
                {minProjectedFs < 1.15 ? "atenção: tendência de instabilidade" : "talude dentro da margem segura"}
              </div>
            </div>
          </div>

          <div style={{ width: "100%", height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={projection} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <XAxis dataKey="hora" tick={{ fill: "#8292aa", fontSize: 11 }} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fill: "#8292aa", fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: "#38bdf8", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--bg-panel-solid)",
                    border: "1px solid var(--border-color)",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <ReferenceLine yAxisId="left" y={78} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: "Crítico (78)", fill: "#f43f5e", fontSize: 10 }} />
                <Bar yAxisId="right" dataKey="precipitationMmH" name="Chuva (mm/h)" fill="rgba(14, 165, 233, 0.45)" radius={[4, 4, 0, 0]} />
                <Line yAxisId="left" type="monotone" dataKey="riskScore" name="Score de Risco" stroke="#6366f1" strokeWidth={2.6} dot={false} />
                <Line yAxisId="left" type="monotone" dataKey="soilMoisture" name="Umidade Solo (%)" stroke="#10b981" strokeWidth={1.8} strokeDasharray="4 2" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card-base">
          <div className="card-header">
            <div className="card-header-left">
              <div className="card-icon-box"><TrendingUp size={18} /></div>
              <div className="card-title">Limiar intensidade–duração (Caine, 1980)</div>
            </div>
            <span className="text-muted" style={{ fontSize: ".76rem" }}>I = 14,82 · D<sup>−0,39</sup></span>
          </div>
          <div className="card-body">
            <ThresholdChart sensors={sensors} />
            <p className="text-muted" style={{ fontSize: ".8rem", marginTop: 10 }}>
              Cada ponto representa uma zona monitorada (intensidade mm/h × duração acumulada). Acima da curva tracejada, a literatura geotécnica indica alta probabilidade de escorregamentos rasos.
            </p>
          </div>
        </div>

        <div className="card-base">
          <div className="card-header">
            <div className="card-header-left">
              <div className="card-icon-box"><AlertTriangle size={18} /></div>
              <div className="card-title">Contexto histórico da região</div>
            </div>
            <span className="badge badge-info">{region.city}/{region.state}</span>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: ".86rem" }}>{region.historicalContext}</p>
            <div className="phys-strip" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
              <div><span>altitude da encosta</span><b>{region.elevationRange}</b></div>
              <div><span>limiar crítico 24h</span><b>{region.historicalCriticalRain24hMm} mm</b></div>
              <div><span>coordenadas GPS</span><b>{region.lat.toFixed(3)}, {region.lon.toFixed(3)}</b></div>
              <div><span>chuva atual (Open-Meteo)</span><b>{weather.current.precipitationMmH.toFixed(1)} mm/h</b></div>
            </div>
            <div className="text-muted" style={{ fontSize: ".76rem" }}>
              Use o multiplicador de chuva acima (2× ou 4×) para simular cenários extremos sobre a previsão real das próximas 24 horas.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
