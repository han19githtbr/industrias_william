import { SensorState } from "@/lib/types";

const LEVEL_COLOR: Record<string, string> = {
  baixo: "var(--status-info)",
  moderado: "var(--status-warning)",
  alto: "#fb923c",
  critico: "var(--status-danger)",
};

export default function TerrainMap({ sensors }: { sensors: SensorState[] }) {
  return (
    <div className="terrain-wrap">
      <svg className="terrain-svg" viewBox="0 0 100 68.75" preserveAspectRatio="none">
        {/* curvas de nível esquemáticas sugerindo uma encosta */}
        <path d="M0 60 Q 25 45 50 52 T 100 40" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="0.6" />
        <path d="M0 45 Q 25 30 50 36 T 100 25" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="0.6" />
        <path d="M0 30 Q 25 16 50 20 T 100 10" fill="none" stroke="rgba(255,255,255,.045)" strokeWidth="0.6" />
        <path d="M0 68 L100 68 L100 55 Q 60 68 0 55 Z" fill="rgba(14,165,233,0.05)" />
      </svg>

      {sensors.map((s) => {
        const color = LEVEL_COLOR[s.latest.riskLevel];
        return (
          <a
            key={s.id}
            href={`#sensor-${s.id}`}
            className={`sensor-pin ${s.latest.riskLevel}`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <span className="sensor-pin-label">
              {s.name} · {s.latest.riskScore}
            </span>
            <span className="sensor-pin-dot" style={{ background: color, opacity: s.online ? 1 : 0.35 }} />
            <span className="sensor-pin-stem" />
          </a>
        );
      })}
    </div>
  );
}
