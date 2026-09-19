import { RiskLevel } from "@/lib/types";

const COLOR: Record<RiskLevel, string> = {
  baixo: "var(--status-info)",
  moderado: "var(--status-warning)",
  alto: "#fb923c",
  critico: "var(--status-danger)",
};

export default function RiskGauge({ value, level, size = 200 }: { value: number; level: RiskLevel; size?: number }) {
  const radius = size / 2 - 14;
  const circumference = Math.PI * radius; // meio círculo
  const pct = Math.max(0, Math.min(100, value)) / 100;
  const dash = circumference * pct;

  return (
    <div className="gauge-wrap" style={{ width: size, height: size / 2 + 20 }}>
      <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`}>
        <path
          d={`M 14 ${size / 2 + 6} A ${radius} ${radius} 0 0 1 ${size - 14} ${size / 2 + 6}`}
          fill="none"
          stroke="var(--bg-input)"
          strokeWidth={14}
          strokeLinecap="round"
        />
        <path
          d={`M 14 ${size / 2 + 6} A ${radius} ${radius} 0 0 1 ${size - 14} ${size / 2 + 6}`}
          fill="none"
          stroke={COLOR[level]}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          style={{ transition: "stroke-dasharray 900ms cubic-bezier(.4,0,.2,1), stroke 400ms" }}
        />
      </svg>
      <div className="gauge-center" style={{ top: size / 2 - 10 }}>
        <div className="gauge-value" style={{ color: COLOR[level] }}>
          {Math.round(value)}
        </div>
        <div className="gauge-caption">score de risco</div>
      </div>
    </div>
  );
}
