"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Cpu,
  Send,
  Users,
  BellRing,
  CheckCircle2,
  Trash2,
  Copy,
  Check,
  Radio,
} from "lucide-react";
import { AlertConfigPublic, SensorState, SubscriberDoc } from "@/lib/types";
import { HardwareTelemetryInput } from "@/lib/simulation";

export default function HardwareAndAlertsPanel({
  sensors,
  alertConfig,
  busy,
  onSendPacket,
  onRefresh,
}: {
  sensors: SensorState[];
  alertConfig: AlertConfigPublic;
  busy: boolean;
  onSendPacket: (payload: HardwareTelemetryInput) => Promise<boolean>;
  onRefresh: () => Promise<void>;
}) {
  // IoT ESP32-S3 tester state
  const [sensorId, setSensorId] = useState(sensors[0]?.id ?? "z1");
  const [soilMoisture, setSoilMoisture] = useState(76);
  const [rainfallMm, setRainfallMm] = useState(4.2);
  const [tiltDeg, setTiltDeg] = useState(1.9);
  const [vibrationMmS, setVibrationMmS] = useState(1.65);
  const [iotSuccess, setIotSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Alert config state
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [enableReal, setEnableReal] = useState(alertConfig.enableRealDispatch);
  const [minLevel, setMinLevel] = useState<"alto" | "critico">(alertConfig.minLevelForDispatch);
  const [cfgMsg, setCfgMsg] = useState<string | null>(null);
  const [testAlertStatus, setTestAlertStatus] = useState<string | null>(null);

  // Community subscribers state
  const [subscribers, setSubscribers] = useState<SubscriberDoc[]>([]);
  const [subName, setSubName] = useState("");
  const [subZone, setSubZone] = useState(sensors[0]?.id ?? "z1");
  const [subChannel, setSubChannel] = useState<"whatsapp" | "telegram" | "sms">("whatsapp");
  const [subContact, setSubContact] = useState("");
  const [subHouse, setSubHouse] = useState(3);
  const [subFeedback, setSubFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/subscribers")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.subscribers)) setSubscribers(d.subscribers);
      })
      .catch(() => {});
  }, []);

  const handleSendIot = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSendPacket({
      sensorId,
      soilMoisture,
      rainfallMm,
      tiltDeg,
      vibrationMmS,
      batteryPct: 88,
      rssiDbm: -56,
      firmwareVersion: "ESP32-S3-v1.4.2",
    });
    if (ok) {
      setIotSuccess(true);
      setTimeout(() => setIotSuccess(false), 3000);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCfgMsg(null);
    const body: Record<string, unknown> = {
      enableRealDispatch: enableReal,
      minLevelForDispatch: minLevel,
    };
    if (botToken.trim()) body.telegramBotToken = botToken.trim();
    if (chatId.trim()) body.telegramChatId = chatId.trim();
    if (webhookUrl.trim()) body.webhookUrl = webhookUrl.trim();

    const res = await fetch("/api/alerts/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setCfgMsg("Configuração salva com sucesso.");
      setBotToken("");
      await onRefresh();
    } else {
      setCfgMsg("Erro ao salvar configuração.");
    }
  };

  const handleTestAlert = async () => {
    setTestAlertStatus("Disparando...");
    const res = await fetch("/api/alerts/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sensorId }),
    });
    const data = await res.json();
    if (res.ok && data.alert) {
      const sentReal = data.alert.dispatchStatus?.some((d: { status: string }) => d.status === "enviado");
      setTestAlertStatus(
        sentReal
          ? "Alerta de teste enviado para canal externo configurado!"
          : "Alerta de teste registrado no feed (configure Telegram/Webhook para disparo externo real)."
      );
      await onRefresh();
    } else {
      setTestAlertStatus("Falha ao disparar teste.");
    }
  };

  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubFeedback(null);
    const res = await fetch("/api/subscribers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: subName,
        zoneId: subZone,
        channel: subChannel,
        contact: subContact,
        householdSize: subHouse,
      }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.subscribers)) {
      setSubscribers(data.subscribers);
      setSubName("");
      setSubContact("");
      setSubFeedback("Morador cadastrado para alertas em tempo real!");
      await onRefresh();
    } else {
      setSubFeedback(data.error || "Erro ao cadastrar.");
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    const res = await fetch(`/api/subscribers?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok && Array.isArray(data.subscribers)) {
      setSubscribers(data.subscribers);
      await onRefresh();
    }
  };

  const espSnippet = `// Firmware ESP32-S3-WROOM-1 (Indústrias William)
HTTPClient http;
http.begin("https://SEU_DOMINIO/api/telemetry");
http.addHeader("Content-Type", "application/json");
String payload = "{\\"sensorId\\":\\"${sensorId}\\",\\"soilMoisture\\":${soilMoisture},\\"rainfallMm\\":${rainfallMm},\\"tiltDeg\\":${tiltDeg},\\"vibrationMmS\\":${vibrationMmS},\\"rssiDbm\\":-56}";
int code = http.POST(payload);`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Hardware ESP32-S3 + Live IoT Ingestion */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card-base">
          <div className="card-header">
            <div className="card-header-left">
              <div className="card-icon-box"><Cpu size={18} /></div>
              <div>
                <div className="card-title">Hardware ESP32-S3-WROOM-1</div>
                <div className="text-muted" style={{ fontSize: ".76rem" }}>
                  Protótipo físico do pitch conectado à API real de ingestão
                </div>
              </div>
            </div>
            <span className="badge badge-success">POST /api/telemetry</span>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="hardware-photo-frame">
              <Image
                src="/images/esp32-prototype.jpg"
                alt="Protótipo circular PCB com ESPRESSIF ESP32-S3-WROOM-1 da Indústrias William"
                width={600}
                height={440}
                className="hardware-photo"
              />
              <div className="hardware-photo-caption">
                <strong>PCB Protótipo Indústrias William</strong> · ESPRESSIF ESP32-S3-WROOM-1 + LiPo + entrada solar/USB
              </div>
            </div>

            <div style={{ position: "relative" }}>
              <pre className="code-block">{espSnippet}</pre>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ position: "absolute", top: 8, right: 8 }}
                onClick={() => {
                  navigator.clipboard?.writeText(espSnippet);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        </div>

        <div className="card-base">
          <div className="card-header">
            <div className="card-header-left">
              <div className="card-icon-box"><Radio size={18} /></div>
              <div>
                <div className="card-title">Injetar Telemetria IoT Real</div>
                <div className="text-muted" style={{ fontSize: ".76rem" }}>
                  Envia pacote HTTP JSON real para o endpoint do sensor escolhido
                </div>
              </div>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={handleSendIot} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="field-label">Nó sensor destino</label>
                <select className="input-select" style={{ width: "100%" }} value={sensorId} onChange={(e) => setSensorId(e.target.value)}>
                  {sensors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id.toUpperCase()} — {s.name} ({s.source})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <div>
                  <label className="field-label">Umidade solo (%)</label>
                  <input type="number" step="0.5" min={0} max={100} className="input-text" value={soilMoisture} onChange={(e) => setSoilMoisture(Number(e.target.value))} />
                </div>
                <div>
                  <label className="field-label">Chuva no ciclo (mm)</label>
                  <input type="number" step="0.1" min={0} max={50} className="input-text" value={rainfallMm} onChange={(e) => setRainfallMm(Number(e.target.value))} />
                </div>
                <div>
                  <label className="field-label">Inclinação (°)</label>
                  <input type="number" step="0.05" min={0} max={45} className="input-text" value={tiltDeg} onChange={(e) => setTiltDeg(Number(e.target.value))} />
                </div>
                <div>
                  <label className="field-label">Vibração (mm/s)</label>
                  <input type="number" step="0.05" min={0} max={30} className="input-text" value={vibrationMmS} onChange={(e) => setVibrationMmS(Number(e.target.value))} />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={busy}>
                {iotSuccess ? <CheckCircle2 size={16} /> : <Send size={16} />}
                {iotSuccess ? "Pacote ESP32-S3 ingerido com sucesso!" : "Enviar pacote para /api/telemetry"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Real Alert Dispatch Config + Community Subscribers */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card-base">
          <div className="card-header">
            <div className="card-header-left">
              <div className="card-icon-box"><BellRing size={18} /></div>
              <div>
                <div className="card-title">Sistema de Aviso Real (APIs)</div>
                <div className="text-muted" style={{ fontSize: ".76rem" }}>
                  Disparo real via Telegram Bot API e Webhook (WhatsApp / Evolution / Twilio)
                </div>
              </div>
            </div>
            <span className={`badge ${alertConfig.enableRealDispatch ? "badge-success" : "badge-neutral"}`}>
              {alertConfig.enableRealDispatch ? "disparo real ativo" : "modo demonstração"}
            </span>
          </div>
          <div className="card-body">
            <form onSubmit={handleSaveConfig} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="grid-2" style={{ gap: 10 }}>
                <div>
                  <label className="field-label">
                    Telegram Bot Token {alertConfig.telegramConfigured && "✓ configurado"}
                  </label>
                  <input
                    type="password"
                    placeholder="123456:ABC-DEF..."
                    className="input-text"
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">
                    Telegram Chat ID {alertConfig.telegramChatIdMasked ? `(${alertConfig.telegramChatIdMasked})` : ""}
                  </label>
                  <input
                    placeholder="-100123456789"
                    className="input-text"
                    value={chatId}
                    onChange={(e) => setChatId(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">
                  Webhook WhatsApp / SMS / Defesa Civil {alertConfig.webhookHost ? `(${alertConfig.webhookHost})` : ""}
                </label>
                <input
                  type="url"
                  placeholder="https://seu-webhook.com/whatsapp-alert"
                  className="input-text"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: ".84rem", cursor: "pointer" }}>
                  <input type="checkbox" checked={enableReal} onChange={(e) => setEnableReal(e.target.checked)} />
                  Ativar envio HTTP real automático nos alertas
                </label>
                <select className="input-select" value={minLevel} onChange={(e) => setMinLevel(e.target.value as "alto" | "critico")}>
                  <option value="alto">A partir de Risco ALTO</option>
                  <option value="critico">Somente CRÍTICO</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="submit" className="btn btn-primary btn-sm">Salvar configuração</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleTestAlert}>
                  <Send size={14} /> Disparar alerta de teste
                </button>
              </div>

              {cfgMsg && <div className="text-muted" style={{ fontSize: ".78rem" }}>{cfgMsg}</div>}
              {testAlertStatus && <div className="text-muted" style={{ fontSize: ".78rem", color: "var(--accent-color)" }}>{testAlertStatus}</div>}
            </form>
          </div>
        </div>

        <div className="card-base">
          <div className="card-header">
            <div className="card-header-left">
              <div className="card-icon-box"><Users size={18} /></div>
              <div>
                <div className="card-title">Portal da Comunidade</div>
                <div className="text-muted" style={{ fontSize: ".76rem" }}>
                  Cadastro de moradores para receber avisos por zona de risco
                </div>
              </div>
            </div>
            <span className="badge badge-info">{subscribers.length} cadastros</span>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <form onSubmit={handleAddSubscriber} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="grid-2" style={{ gap: 10 }}>
                <input
                  required
                  placeholder="Nome do morador / líder"
                  className="input-text"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                />
                <select className="input-select" value={subZone} onChange={(e) => setSubZone(e.target.value)}>
                  {sensors.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid-3" style={{ gap: 10 }}>
                <select className="input-select" value={subChannel} onChange={(e) => setSubChannel(e.target.value as "whatsapp" | "telegram" | "sms")}>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="telegram">Telegram</option>
                  <option value="sms">SMS</option>
                </select>
                <input
                  required
                  placeholder="Telefone ou @usuario"
                  className="input-text"
                  value={subContact}
                  onChange={(e) => setSubContact(e.target.value)}
                />
                <input
                  type="number"
                  min={1}
                  max={20}
                  title="Pessoas na residência"
                  className="input-text"
                  value={subHouse}
                  onChange={(e) => setSubHouse(Number(e.target.value))}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">Cadastrar morador na zona</button>
              {subFeedback && <div style={{ fontSize: ".78rem", color: "var(--status-success)" }}>{subFeedback}</div>}
            </form>

            <div className="subscriber-list">
              {subscribers.map((sub) => (
                <div key={sub.id} className="subscriber-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: ".83rem" }}>{sub.name}</div>
                    <div className="text-muted" style={{ fontSize: ".73rem" }}>
                      {sub.zoneName} · {sub.channel.toUpperCase()} ({sub.contact}) · {sub.householdSize} pessoas
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteSubscriber(sub.id)}
                    aria-label="Remover cadastro"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
