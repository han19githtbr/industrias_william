"use client";

import { Shield } from "lucide-react";
import { SafePoint, SensorState } from "@/lib/types";

const LEVEL_COLOR: Record<string, string> = {
  baixo: "var(--status-info)",
  moderado: "var(--status-warning)",
  alto: "#fb923c",
  critico: "var(--status-danger)",
};

const LEVEL_HALO: Record<string, string> = {
  baixo: "rgba(14, 165, 233, 0.14)",
  moderado: "rgba(245, 158, 11, 0.20)",
  alto: "rgba(251, 146, 60, 0.28)",
  critico: "rgba(244, 63, 94, 0.36)",
};

export default function TerrainMap({
  sensors,
  safePoints = [],
  selectedId,
  rainIntensity = 0,
  onSelect,
}: {
  sensors: SensorState[];
  safePoints?: SafePoint[];
  selectedId?: string | null;
  rainIntensity?: number;
  onSelect?: (sensorId: string) => void;
}) {
  const isRaining = rainIntensity >= 1;
  const heavyRain = rainIntensity >= 20;

  return (
    <div className="terrain-wrap">
      <svg className="terrain-svg" viewBox="0 0 100 68.75" preserveAspectRatio="none">
        <defs>
          <radialGradient id="slopeElev" cx="50%" cy="10%" r="85%">
            <stop offset="0%" stopColor="rgba(99, 102, 241, 0.14)" />
            <stop offset="60%" stopColor="rgba(14, 165, 233, 0.05)" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="100" height="68.75" fill="url(#slopeElev)" />

        {/* Curvas de nível topográficas */}
        <path d="M0 16 Q 26 6 52 14 T 100 9" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="0.45" />
        <path d="M0 28 Q 28 16 54 22 T 100 17" fill="none" stroke="rgba(255,255,255,.065)" strokeWidth="0.45" />
        <path d="M0 40 Q 25 28 52 34 T 100 28" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="0.45" />
        <path d="M0 52 Q 25 40 50 47 T 100 39" fill="none" stroke="rgba(255,255,255,.055)" strokeWidth="0.45" />
        <path d="M0 62 Q 30 52 58 58 T 100 50" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="0.45" />

        {/* Córrego / linha de drenagem natural */}
        <path
          d="M 22 6 C 32 22, 44 36, 56 68"
          fill="none"
          stroke="rgba(56, 189, 248, 0.25)"
          strokeWidth="0.9"
          strokeDasharray="2 1.5"
        />

        {/* Halos térmicos de risco por sensor */}
        {sensors.map((s) => (
          <circle
            key={`halo-${s.id}`}
            cx={s.x}
            cy={s.y * 0.6875}
            r={s.latest.riskLevel === "critico" ? 11 : s.latest.riskLevel === "alto" ? 8.5 : 6}
            fill={LEVEL_HALO[s.latest.riskLevel]}
            className={s.latest.riskLevel === "critico" ? "map-halo-pulse" : ""}
          />
        ))}
      </svg>

      {isRaining && (
        <div className={`rain-overlay ${heavyRain ? "heavy" : ""}`} aria-hidden="true" />
      )}

      {/* Pontos de apoio / abrigo seguro */}
      {safePoints.map((sp) => (
        <div
          key={sp.id}
          className="safe-point-pin"
          style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
          title={`${sp.name} — ${sp.address} (cap. ${sp.capacity})`}
        >
          <Shield size={11} />
          <span>{sp.name}</span>
        </div>
      ))}

      {/* Pinos de sensores IoT */}
      {sensors.map((s) => {
        const color = LEVEL_COLOR[s.latest.riskLevel];
        const isSelected = selectedId === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect?.(s.id)}
            className={`sensor-pin ${s.latest.riskLevel} ${isSelected ? "selected" : ""}`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            aria-label={`Inspecionar ${s.name}, score ${s.latest.riskScore}`}
          >
            <span className="sensor-pin-label">
              {s.name} · {s.latest.riskScore}
            </span>
            <span className="sensor-pin-dot" style={{ background: color, opacity: s.online ? 1 : 0.35 }} />
            <span className="sensor-pin-stem" />
          </button>
        );
      })}

      <div className="terrain-legend">
        <span><i style={{ background: "var(--status-info)" }} /> Baixo</span>
        <span><i style={{ background: "var(--status-warning)" }} /> Moderado/Alto</span>
        <span><i style={{ background: "var(--status-danger)" }} /> Crítico</span>
        <span><i style={{ background: "var(--status-success)" }} /> Ponto de Apoio</span>
      </div>
    </div>
  );
}
