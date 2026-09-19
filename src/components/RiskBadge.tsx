import { RiskLevel } from "@/lib/types";

const LABELS: Record<RiskLevel, string> = {
  baixo: "Risco baixo",
  moderado: "Risco moderado",
  alto: "Risco alto",
  critico: "Risco crítico",
};

const CLASSES: Record<RiskLevel, string> = {
  baixo: "badge-info",
  moderado: "badge-warning",
  alto: "badge-warning",
  critico: "badge-danger",
};

export default function RiskBadge({ level, compact }: { level: RiskLevel; compact?: boolean }) {
  return (
    <span className={`badge ${CLASSES[level]}`}>
      <span className="badge-dot" />
      {compact ? level.toUpperCase() : LABELS[level]}
    </span>
  );
}
