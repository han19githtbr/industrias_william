import { AlertTriangle } from "lucide-react";
import { SensorState } from "@/lib/types";

export default function GlobalBanner({ sensors }: { sensors: SensorState[] }) {
  const critical = sensors.filter((s) => s.latest.riskLevel === "critico");
  const confirmed = sensors.filter((s) => s.eventConfirmed);

  if (!critical.length) return null;

  return (
    <div className="global-banner">
      <AlertTriangle size={16} />
      {confirmed.length > 0
        ? `Deslizamento confirmado em ${confirmed.map((s) => s.name).join(", ")} — equipes acionadas.`
        : `Risco crítico em ${critical.length} zona${critical.length > 1 ? "s" : ""}: ${critical
            .map((s) => s.name)
            .join(", ")}.`}
    </div>
  );
}
