import { SensorState } from "@/lib/types";
import { caineThreshold } from "@/lib/science";

const W = 420, H = 260, PAD = { l: 46, r: 14, t: 14, b: 38 };
const X0 = Math.log10(0.25), X1 = Math.log10(100), Y0 = Math.log10(0.5), Y1 = Math.log10(200);
const px = (d: number) => PAD.l + ((Math.log10(Math.max(d, 0.25)) - X0) / (X1 - X0)) * (W - PAD.l - PAD.r);
const py = (i: number) => H - PAD.b - ((Math.log10(Math.max(i, 0.5)) - Y0) / (Y1 - Y0)) * (H - PAD.t - PAD.b);
const COLOR = { baixo: "var(--status-info)", moderado: "var(--status-warning)", alto: "#fb923c", critico: "var(--status-danger)" };

export default function ThresholdChart({ sensors }: { sensors: SensorState[] }) {
  const curve = Array.from({ length: 30 }, (_, k) => {
    const d = Math.pow(10, X0 + ((X1 - X0) * k) / 29);
    return `${px(d)},${py(caineThreshold(d))}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="thr-chart" role="img" aria-label="Limiar intensidade-duração de Caine">
      {[1, 10, 100].map((i) => (
        <g key={i}>
          <line x1={PAD.l} x2={W - PAD.r} y1={py(i)} y2={py(i)} stroke="var(--border-subtle)" />
          <text x={PAD.l - 6} y={py(i) + 3} textAnchor="end" className="thr-tick">{i}</text>
        </g>
      ))}
      {[0.5, 1, 6, 24, 96].map((d) => (
        <g key={d}>
          <line y1={PAD.t} y2={H - PAD.b} x1={px(d)} x2={px(d)} stroke="var(--border-subtle)" />
          <text x={px(d)} y={H - PAD.b + 14} textAnchor="middle" className="thr-tick">{d}</text>
        </g>
      ))}
      <polygon points={`${curve} ${W - PAD.r},${PAD.t} ${px(0.25)},${PAD.t}`} fill="var(--status-danger-soft)" />
      <polyline points={curve} fill="none" stroke="var(--status-danger)" strokeWidth="1.6" strokeDasharray="5 3" />
      <text x={W - PAD.r - 4} y={PAD.t + 14} textAnchor="end" className="thr-tick" fill="var(--status-danger)">deslizamentos rasos prováveis</text>
      <text x={(W + PAD.l) / 2} y={H - 6} textAnchor="middle" className="thr-tick">duração da chuva (h)</text>
      <text transform={`translate(12 ${H / 2}) rotate(-90)`} textAnchor="middle" className="thr-tick">intensidade (mm/h)</text>
      {sensors.map((s) => (
        <circle key={s.id} cx={px(s.latest.rainDurH)} cy={py(s.latest.intensity)} r={5}
          fill={COLOR[s.latest.riskLevel]} stroke="var(--bg-panel-solid)" strokeWidth="1.5"
          style={{ transition: "cx 600ms, cy 600ms" }}><title>{s.name}</title></circle>
      ))}
    </svg>
  );
}
