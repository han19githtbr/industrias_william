"use client";

export default function SlopeCrossSection({
  slopeDeg,
  depth,
  saturationPct,
  fs,
  zoneName,
}: {
  slopeDeg: number;
  depth: number;
  saturationPct: number;
  fs: number;
  zoneName?: string;
}) {
  const angle = Math.max(8, Math.min(48, slopeDeg));
  const rad = (angle * Math.PI) / 180;
  const sat = Math.max(0, Math.min(100, saturationPct));

  // Coordenadas da seção transversal no viewBox 360x200
  const x0 = 40;
  const y0 = 158;
  const run = 250;
  const rise = Math.min(118, Math.tan(rad) * run * 0.68);
  const x1 = x0 + run;
  const y1 = y0 - rise;

  // Espessura visual da camada de solo (proporcional a depth)
  const layerPx = Math.max(18, Math.min(42, depth * 11));
  const satPx = (layerPx * sat) / 100;

  const statusColor =
    fs < 1.0
      ? "var(--status-danger)"
      : fs < 1.3
      ? "var(--status-warning)"
      : "var(--status-success)";

  return (
    <div className="cross-section-wrap">
      <svg viewBox="0 0 360 195" className="cross-section-svg" role="img" aria-label="Perfil geotécnico do talude">
        <defs>
          <linearGradient id="bedrockGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(100,116,139,0.28)" />
            <stop offset="100%" stopColor="rgba(15,23,42,0.75)" />
          </linearGradient>
          <linearGradient id="soilGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(180,130,85,0.48)" />
            <stop offset="100%" stopColor="rgba(120,82,48,0.62)" />
          </linearGradient>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(14,165,233,0.45)" />
            <stop offset="100%" stopColor="rgba(6,182,212,0.72)" />
          </linearGradient>
        </defs>

        {/* Subleito rochoso */}
        <polygon
          points={`${x0},${y0} ${x1},${y1} ${x1},182 ${x0},182`}
          fill="url(#bedrockGrad)"
          stroke="rgba(148,163,184,0.25)"
          strokeWidth="1"
        />

        {/* Camada de solo residual / coluvial */}
        <polygon
          points={`${x0},${y0 - layerPx} ${x1},${y1 - layerPx} ${x1},${y1} ${x0},${y0}`}
          fill="url(#soilGrad)"
          stroke="rgba(217,168,120,0.45)"
          strokeWidth="1.2"
          style={{ transition: "all 450ms ease" }}
        />

        {/* Lençol / saturação subindo pela base do plano de ruptura */}
        {satPx > 1 && (
          <polygon
            points={`${x0},${y0 - satPx} ${x1},${y1 - satPx} ${x1},${y1} ${x0},${y0}`}
            fill="url(#waterGrad)"
            style={{ transition: "all 450ms ease" }}
          />
        )}

        {/* Plano potencial de deslizamento */}
        <line
          x1={x0}
          y1={y0}
          x2={x1}
          y2={y1}
          stroke={statusColor}
          strokeWidth="2"
          strokeDasharray="6 4"
        />

        {/* Sensor ESP32-S3 instalado na crista */}
        <g transform={`translate(${x1 - 54}, ${y1 - layerPx - 14})`}>
          <rect x="-8" y="0" width="16" height="10" rx="3" fill="var(--accent-color)" />
          <line x1="0" y1="10" x2="0" y2="24" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="0" cy="-3" r="2.2" fill="#10b981">
            <animate attributeName="opacity" values="1;0.25;1" dur="1.8s" repeatCount="indefinite" />
          </circle>
        </g>

        {/* Vetor de força atuante descendo o talude */}
        <g transform={`translate(${(x0 + x1) / 2}, ${(y0 + y1) / 2 - layerPx * 0.55}) rotate(${-angle})`}>
          <line x1="22" y1="0" x2="-22" y2="0" stroke={statusColor} strokeWidth="2.4" />
          <polygon points="-24,0 -15,-4.5 -15,4.5" fill={statusColor} />
        </g>

        {/* Rótulos técnicos */}
        <text x="16" y="22" className="thr-tick" style={{ fontSize: 10 }}>
          {zoneName ? `${zoneName} · ` : ""}β = {slopeDeg.toFixed(0)}° · z = {depth.toFixed(1)} m
        </text>
        <text x="16" y="36" className="thr-tick" style={{ fill: "#38bdf8", fontSize: 9.5 }}>
          saturação (m): {sat.toFixed(0)}%
        </text>
        <text x="344" y="22" textAnchor="end" className="thr-tick" style={{ fill: statusColor, fontSize: 11, fontWeight: 700 }}>
          FS = {fs.toFixed(2)}
        </text>
        <text x={x0 + 8} y="174" className="thr-tick" style={{ fontSize: 8.5 }}>
          rocha matriz (plano de ruptura tracejado)
        </text>
      </svg>
    </div>
  );
}
