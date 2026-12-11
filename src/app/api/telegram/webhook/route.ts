import { webhookCallback } from "grammy";
import { NextResponse } from "next/server";
import { getInitializedBot } from "@/lib/telegram-bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const bot = await getInitializedBot(req.url);
    const handleUpdate = webhookCallback(bot, "std/http");
    return await handleUpdate(req);
  } catch (error) {
    console.error("[QACHON.UZ] Webhook POST error:", error);
    return NextResponse.json(
      { ok: false, error: "Webhook so'rovini qayta ishlashda xatolik." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "QACHON.UZ Telegram webhook faol.",
  });
}
