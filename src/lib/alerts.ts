import { AlertConfigDoc, AlertConfigPublic, AlertDoc, DispatchResult } from "./types";

export function maskAlertConfig(cfg: AlertConfigDoc): AlertConfigPublic {
  const tokenOk = Boolean(cfg.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN);
  const chatId = cfg.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID || "";
  const webhookUrl = cfg.webhookUrl?.trim() || process.env.ALERT_WEBHOOK_URL || "";

  let webhookHost = "";
  if (webhookUrl) {
    try {
      webhookHost = new URL(webhookUrl).host;
    } catch {
      webhookHost = "URL inválida";
    }
  }

  return {
    telegramConfigured: tokenOk && Boolean(chatId),
    telegramChatIdMasked: chatId ? `${chatId.slice(0, 3)}***${chatId.slice(-2)}` : "",
    webhookConfigured: Boolean(webhookUrl),
    webhookHost,
    enableRealDispatch: cfg.enableRealDispatch,
    minLevelForDispatch: cfg.minLevelForDispatch,
  };
}

function levelPriority(level: string): number {
  return level === "critico" ? 3 : level === "alto" ? 2 : level === "moderado" ? 1 : 0;
}

export async function dispatchAlertNotifications(
  alert: AlertDoc,
  cfg: AlertConfigDoc,
  regionName: string,
  force = false
): Promise<DispatchResult[]> {
  const results: DispatchResult[] = [];
  const shouldSendReal =
    force ||
    (cfg.enableRealDispatch &&
      levelPriority(alert.level) >= levelPriority(cfg.minLevelForDispatch));

  const botToken = cfg.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = cfg.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID;
  const webhookUrl = cfg.webhookUrl?.trim() || process.env.ALERT_WEBHOOK_URL;

  const formattedText =
    `🚨 *INDÚSTRIAS WILLIAM — ALERTA DE ENCOSTA*\n` +
    `📍 *Região:* ${regionName}\n` +
    `⛰️ *Zona:* ${alert.zoneName}\n` +
    `⚠️ *Nível:* ${alert.level.toUpperCase()} (Score ${alert.riskScore}/100)\n` +
    `📝 ${alert.message}\n` +
    `🕒 ${new Date(alert.timestamp).toLocaleString("pt-BR")}`;

  if (shouldSendReal && botToken && chatId && alert.channels.includes("telegram")) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: formattedText,
          parse_mode: "Markdown",
        }),
      });
      if (res.ok) {
        results.push({ channel: "telegram", status: "enviado", detail: "Entregue via Telegram Bot API" });
      } else {
        const errTxt = await res.text().catch(() => "");
        results.push({ channel: "telegram", status: "erro", detail: `HTTP ${res.status}: ${errTxt.slice(0, 80)}` });
      }
    } catch (e) {
      results.push({
        channel: "telegram",
        status: "erro",
        detail: e instanceof Error ? e.message : "Falha na requisição Telegram",
      });
    }
  }

  if (shouldSendReal && webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "industrias-william",
          region: regionName,
          alert,
          text: formattedText.replace(/\*/g, ""),
        }),
      });
      results.push({
        channel: "whatsapp",
        status: res.ok ? "enviado" : "erro",
        detail: res.ok ? "Webhook disparado com sucesso" : `Webhook HTTP ${res.status}`,
      });
    } catch (e) {
      results.push({
        channel: "whatsapp",
        status: "erro",
        detail: e instanceof Error ? e.message : "Erro no webhook",
      });
    }
  }

  // Canais sem integração externa configurada ficam explicitamente marcados como simulados
  for (const ch of alert.channels) {
    if (!results.some((r) => r.channel === ch)) {
      results.push({
        channel: ch,
        status: "simulado",
        detail: "Pipeline pronto (configure Webhook/Telegram para envio real)",
      });
    }
  }

  return results;
}
