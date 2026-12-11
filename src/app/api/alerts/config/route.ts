import { NextResponse } from "next/server";
import { maskAlertConfig } from "@/lib/alerts";
import { updateAlertConfig } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const updated = await updateAlertConfig({
      ...(body.telegramBotToken !== undefined ? { telegramBotToken: String(body.telegramBotToken).trim() } : {}),
      ...(body.telegramChatId !== undefined ? { telegramChatId: String(body.telegramChatId).trim() } : {}),
      ...(body.webhookUrl !== undefined ? { webhookUrl: String(body.webhookUrl).trim() } : {}),
      ...(body.enableRealDispatch !== undefined ? { enableRealDispatch: Boolean(body.enableRealDispatch) } : {}),
      ...(body.minLevelForDispatch === "alto" || body.minLevelForDispatch === "critico"
        ? { minLevelForDispatch: body.minLevelForDispatch }
        : {}),
    });
    return NextResponse.json({ ok: true, alertConfig: maskAlertConfig(updated) });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao salvar configuração de alertas." },
      { status: 500 }
    );
  }
}
