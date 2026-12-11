"use client";

import { RotateCcw, CloudRain, Sliders } from "lucide-react";
import { REGIONS, SCENARIOS } from "@/lib/zones";
import { RegionId, ScenarioId, WeatherMode, WeatherSnapshot } from "@/lib/types";

export default function ScenarioControls({
  current,
  weatherMode,
  regionId,
  weather,
  busy,
  onSelect,
  onWeatherMode,
  onRegionChange,
  onReset,
}: {
  current: ScenarioId;
  weatherMode: WeatherMode;
  regionId: RegionId;
  weather: WeatherSnapshot;
  busy: boolean;
  onSelect: (s: ScenarioId) => void;
  onWeatherMode: (m: WeatherMode) => void;
  onRegionChange: (r: RegionId) => void;
  onReset: () => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <label className="field-label">Região monitorada (GPS real)</label>
        <select
          className="input-select"
          style={{ width: "100%" }}
          disabled={busy}
          value={regionId}
          onChange={(e) => onRegionChange(e.target.value as RegionId)}
        >
          {REGIONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} — {r.city}/{r.state}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="field-label">Fonte climática do motor</label>
        <div className="mode-switch">
          <button
            type="button"
            disabled={busy}
            className={`mode-btn ${weatherMode === "real" ? "active" : ""}`}
            onClick={() => onWeatherMode("real")}
          >
            <CloudRain size={14} /> Clima Real (Ao Vivo)
          </button>
          <button
            type="button"
            disabled={busy}
            className={`mode-btn ${weatherMode === "simulacao" ? "active" : ""}`}
            onClick={() => onWeatherMode("simulacao")}
          >
            <Sliders size={14} /> Simular Cenário
          </button>
        </div>
      </div>

      {weatherMode === "real" ? (
        <div className="metric" style={{ border: "1px solid var(--accent-border)", background: "var(--accent-soft)" }}>
          <div className="metric-label" style={{ color: "var(--accent-color)" }}>
            Open-Meteo ao vivo · {weather.current.weatherLabel}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: ".84rem" }}>
            <span>Chuva atual: <strong>{weather.current.precipitationMmH.toFixed(1)} mm/h</strong></span>
            <span>{weather.current.temperatureC.toFixed(0)}°C · {weather.current.humidityPct}% UR</span>
          </div>
          <div className="text-muted" style={{ fontSize: ".73rem", marginTop: 6 }}>
            O motor geotécnico está sendo alimentado em tempo real pela precipitação medida nesta região.
          </div>
        </div>
      ) : (
        <div className="scenario-grid">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              disabled={busy}
              onClick={() => onSelect(s.id)}
              className={`scenario-option ${current === s.id ? "active" : ""}`}
            >
              <span className="scenario-dot" style={{ background: s.color }} />
              <span>
                <span className="scenario-option-title">{s.label}</span>
                <div className="scenario-option-desc">{s.description}</div>
              </span>
            </button>
          ))}
        </div>
      )}

      <button className="btn btn-secondary btn-sm" style={{ width: "100%" }} onClick={onReset} disabled={busy}>
        <RotateCcw size={14} /> Reiniciar simulação da região
      </button>
    </div>
  );
}
