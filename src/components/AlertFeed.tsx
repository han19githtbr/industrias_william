import { MessageCircle, Send, Smartphone, Siren, BellOff, CheckCheck } from "lucide-react";
import { AlertDoc, AlertChannel } from "@/lib/types";

const CHANNEL_ICON: Record<AlertChannel, React.ReactNode> = {
  whatsapp: <MessageCircle size={11} />,
  telegram: <Send size={11} />,
  sms: <Smartphone size={11} />,
  sirene: <Siren size={11} />,
};

const CHANNEL_LABEL: Record<AlertChannel, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  sms: "SMS",
  sirene: "Sirene local",
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function AlertFeed({
  alerts,
  onAcknowledge,
}: {
  alerts: AlertDoc[];
  onAcknowledge?: (alertId: string) => void;
}) {
  if (!alerts.length) {
    return (
      <div className="empty-feed">
        <BellOff size={22} style={{ marginBottom: 8, opacity: 0.6 }} />
        <div>Nenhum alerta disparado ainda. Troque para &ldquo;Chuva forte&rdquo; ou &ldquo;Tempestade extrema&rdquo; para ver o sistema reagir.</div>
      </div>
    );
  }

  return (
    <div className="alert-feed">
      {alerts.map((a, i) => {
        const sentReal = a.dispatchStatus?.some((d) => d.status === "enviado");
        return (
          <div key={a.id || i} className={`alert-item ${a.kind === "evento-confirmado" ? "evento-confirmado" : a.level}`}>
            <div className="alert-item-head">
              <span className="alert-item-zone">{a.zoneName}</span>
              <span className="alert-item-time">{fmtTime(a.timestamp)}</span>
            </div>
            <div className="alert-item-msg">{a.message}</div>
            <div className="alert-item-channels">
              {a.channels.map((c) => (
                <span key={c} className="channel-chip">
                  {CHANNEL_ICON[c]} {CHANNEL_LABEL[c]}
                </span>
              ))}
              <span className="channel-chip">{a.recipients.toLocaleString("pt-BR")} notificados</span>
              {sentReal && (
                <span className="channel-chip" style={{ color: "var(--status-success)", borderColor: "var(--status-success-border)" }}>
                  envio real OK
                </span>
              )}
            </div>

            {onAcknowledge && a.kind !== "normalizacao" && (
              <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end" }}>
                {a.acknowledged ? (
                  <span className="badge badge-success" style={{ padding: "3px 9px", fontSize: ".66rem" }}>
                    <CheckCheck size={12} /> Reconhecido ({a.acknowledgedBy || "Central"})
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: "4px 10px", fontSize: ".72rem" }}
                    onClick={() => onAcknowledge(a.id)}
                  >
                    <CheckCheck size={12} /> Reconhecer / Acionar equipe
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
