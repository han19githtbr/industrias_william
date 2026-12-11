import { NextResponse } from "next/server";
import { addSubscriber, listSubscribers, removeSubscriber } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const subscribers = await listSubscribers();
    return NextResponse.json({ subscribers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erro ao listar inscritos." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.name || !body.zoneId || !body.contact) {
      return NextResponse.json({ error: "Preencha nome, zona e contato." }, { status: 400 });
    }
    const channel = body.channel === "telegram" || body.channel === "sms" ? body.channel : "whatsapp";
    const subscribers = await addSubscriber({
      name: String(body.name).slice(0, 70),
      zoneId: String(body.zoneId),
      channel,
      contact: String(body.contact).slice(0, 60),
      householdSize: Math.max(1, Math.min(20, Number(body.householdSize ?? 3))),
    });
    return NextResponse.json({ ok: true, subscribers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erro ao cadastrar morador." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID obrigatório." }, { status: 400 });
    }
    const subscribers = await removeSubscriber(id);
    return NextResponse.json({ ok: true, subscribers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erro ao remover inscrito." }, { status: 500 });
  }
}
