"use client";

import { Droplets, CloudRain, Compass, Activity, BatteryMedium, WifiOff, Users, Cpu } from "lucide-react";
import { SensorState } from "@/lib/types";
import SensorSparkline from "./SensorSparkline";
import RiskBadge from "./RiskBadge";
import AnimatedNumber from "./AnimatedNumber";

function Meter({ pct, level }: { pct: number; level: string }) {
  return (
    <div className="meter-track">
      <div className={`meter-fill risk-fill-${level}`} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export default function SensorCard({
  sensor,
  selected,
  onSelect,
}: {
  sensor: SensorState;
  selected?: boolean;
  onSelect?: (sensorId: string) => void;
}) {
  const r = sensor.latest;
  const level = r.riskLevel;

  return (
    <div
      id={`sensor-${sensor.id}`}
      onClick={() => onSelect?.(sensor.id)}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelect && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect(sensor.id);
        }
      }}
      className={`sensor-card ${level} ${!sensor.online ? "offline" : ""} ${selected ? "selected" : ""}`}
      style={{ cursor: onSelect ? "pointer" : undefined }}
    >
      <div className="sensor-card-top">
        <div>
          <div className="sensor-card-name" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {sensor.name}
            {sensor.source === "hardware" && (
              <span className="badge badge-success" style={{ padding: "2px 7px", fontSize: ".64rem" }}>
                <Cpu size={10} /> ESP32
              </span>
            )}
          </div>
          <div className="sensor-card-desc">{sensor.description}</div>
        </div>
        {sensor.online ? (
          <RiskBadge level={level} />
        ) : (
          <span className="badge badge-neutral">
            <WifiOff size={12} /> offline
          </span>
        )}
      </div>

      <div className="metric-row">
        <div className="metric">
          <div className="metric-label"><Droplets size={12} /> umidade do solo</div>
          <div className="metric-value"><AnimatedNumber value={r.soilMoisture} decimals={0} />%</div>
          <Meter pct={r.soilMoisture} level={level} />
        </div>
        <div className="metric">
          <div className="metric-label"><CloudRain size={12} /> chuva acumulada</div>
          <div className="metric-value"><AnimatedNumber value={r.rainfallAccum} decimals={0} />mm</div>
          <Meter pct={(r.rainfallAccum / 120) * 100} level={level} />
        </div>
        <div className="metric">
          <div className="metric-label"><Compass size={12} /> inclinação</div>
          <div className="metric-value"><AnimatedNumber value={r.tilt} decimals={2} />°</div>
          <Meter pct={(r.tilt / 7) * 100} level={level} />
        </div>
        <div className="metric">
          <div className="metric-label"><Activity size={12} /> vibração</div>
          <div className="metric-value"><AnimatedNumber value={r.vibration} decimals={2} />mm/s</div>
          <Meter pct={(r.vibration / 6) * 100} level={level} />
        </div>
      </div>

      <div className="phys-strip">
        <div><span>fator seg.</span><b className={r.fs < 1 ? "fs-fail" : r.fs < 1.3 ? "fs-warn" : "fs-ok"}><AnimatedNumber value={r.fs} decimals={2} /></b></div>
        <div><span>poropressão</span><b><AnimatedNumber value={r.porePressure} decimals={1} /> kPa</b></div>
        <div><span>chuva ÷ limiar</span><b className={r.thresholdRatio > 1 ? "fs-fail" : ""}><AnimatedNumber value={r.thresholdRatio} decimals={2} />×</b></div>
        <div><span>taxa incl.</span><b><AnimatedNumber value={r.tiltRate} decimals={2} />°/h</b></div>
      </div>
      <div className="phys-params">
        β {sensor.slopeDeg}° · z {sensor.depth.toFixed(1)} m · c′ {sensor.cohesion} kPa · φ′ {sensor.friction}° · {sensor.rssiDbm} dBm
      </div>
      {r.ttfMin != null && (
        <div className="badge badge-danger" style={{ justifyContent: "center" }}>
          <span className="badge-dot" /> ruptura estimada em ~{r.ttfMin} min (velocidade inversa)
        </div>
      )}

      <SensorSparkline history={sensor.history} level={level} />

      <div className="risk-strip">
        <div>
          <div className="metric-label">score de risco</div>
          <div className={`risk-score-big risk-${level}`}>
            <AnimatedNumber value={r.riskScore} decimals={0} />
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="metric-label" style={{ justifyContent: "flex-end" }}>
            <BatteryMedium size={12} /> bateria {sensor.battery.toFixed(0)}%
          </div>
          <div className="metric-label" style={{ justifyContent: "flex-end", marginTop: 4 }}>
            <Users size={12} /> {sensor.households} famílias na área
          </div>
        </div>
      </div>

      {sensor.eventConfirmed && (
        <div className="badge badge-danger" style={{ justifyContent: "center" }}>
          <span className="badge-dot" /> deslizamento confirmado nesta zona
        </div>
      )}
    </div>
  );
}
