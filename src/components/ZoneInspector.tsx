"use client";

import { Cpu, MapPin, ShieldCheck, Radio, X } from "lucide-react";
import { SensorState } from "@/lib/types";
import { HardwareTelemetryInput } from "@/lib/simulation";
import SlopeCrossSection from "./SlopeCrossSection";
import RiskBadge from "./RiskBadge";

export default function ZoneInspector({
  sensor,
  busy,
  onClose,
  onSendPacket,
}: {
  sensor: SensorState;
  busy: boolean;
  onClose: () => void;
  onSendPacket: (payload: HardwareTelemetryInput) => Promise<boolean>;
}) {
  const r = sensor.latest;

  return (
    <div className="card-base inspector-card">
      <div className="card-header">
        <div className="card-header-left">
          <div className="card-icon-box"><Cpu size={18} /></div>
          <div>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {sensor.name}
              <RiskBadge level={r.riskLevel} compact />
              <span className={`badge ${sensor.source === "hardware" ? "badge-success" : "badge-neutral"}`}>
                {sensor.source === "hardware" ? "ESP32-S3 ao vivo" : "motor físico"}
              </span>
            </div>
            <div className="text-muted" style={{ fontSize: ".76rem" }}>{sensor.description}</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar inspetor">
          <X size={16} />
        </button>
      </div>

      <div className="card-body thr-grid" style={{ gap: 18 }}>
        <SlopeCrossSection
          slopeDeg={sensor.slopeDeg}
          depth={sensor.depth}
          saturationPct={r.soilMoisture}
          fs={r.fs}
          zoneName={sensor.name}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="phys-strip" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
            <div><span>tipo de solo</span><b style={{ fontSize: ".88rem" }}>{sensor.soilType}</b></div>
            <div><span>sinal Wi-Fi / LoRa</span><b>{sensor.rssiDbm} dBm</b></div>
            <div><span>firmware nó</span><b style={{ fontSize: ".85rem" }}>{sensor.firmwareVersion}</b></div>
            <div><span>famílias protegidas</span><b>{sensor.households}</b></div>
          </div>

          <div className="metric" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={18} style={{ color: "var(--status-success)", flexShrink: 0 }} />
            <div>
              <div className="metric-label"><MapPin size={11} /> rota / ponto de apoio</div>
              <div style={{ fontSize: ".84rem", fontWeight: 600, marginTop: 2 }}>{sensor.evacuationPoint}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-secondary btn-sm"
              disabled={busy}
              onClick={() =>
                onSendPacket({
                  sensorId: sensor.id,
                  soilMoisture: Math.min(96, Math.round(r.soilMoisture + 14)),
                  rainfallMm: 4.5,
                  tiltDeg: Number((r.tilt + 0.6).toFixed(2)),
                  vibrationMmS: Number((r.vibration + 1.1).toFixed(2)),
                  batteryPct: Math.max(20, Math.round(sensor.battery)),
                  rssiDbm: -54,
                  firmwareVersion: "ESP32-S3-v1.4.2",
                })
              }
            >
              <Radio size={14} /> Simular pacote ESP32-S3 (+saturação)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
