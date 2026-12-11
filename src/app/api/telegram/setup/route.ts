import { Api } from "grammy";
import { NextResponse } from "next/server";
import { getAppBaseUrl } from "@/lib/telegram-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "TELEGRAM_BOT_TOKEN sozlanmagan." },
      { status: 500 }
    );
  }

  const requiredSecret = process.env.WEBHOOK_SETUP_SECRET?.trim();
  if (requiredSecret) {
    const url = new URL(req.url);
    const provided = url.searchParams.get("secret");
    if (provided !== requiredSecret) {
      return NextResponse.json(
        { ok: false, error: "Noto'g'ri maxfiy kalit (secret)." },
        { status: 403 }
      );
    }
  }

  const baseUrl = getAppBaseUrl(req.url);
  if (!baseUrl.startsWith("https://")) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Telegram webhook faqat HTTPS manzilni qabul qiladi. APP_URL ga Render/Vercel HTTPS manzilingizni kiriting.",
        detectedBaseUrl: baseUrl,
      },
      { status: 400 }
    );
  }

  const webhookUrl = `${baseUrl}/api/telegram/webhook`;

  try {
    const api = new Api(token);
    const me = await api.getMe();

    await api.setWebhook(webhookUrl, {
      allowed_updates: ["message", "callback_query", "my_chat_member"],
      drop_pending_updates: false,
    });

    await api.setMyCommands([
      { command: "start", description: "Bot haqida va boshlash" },
      { command: "yangi", description: "Yangi uchrashuv jadvalini ochish" },
      { command: "yordam", description: "Foydalanish bo'yicha yordam" },
    ]);

    try {
      await api.setChatMenuButton({
        menu_button: {
          type: "web_app",
          text: "QACHON.UZ",
          web_app: { url: baseUrl },
        },
      });
    } catch {
      // Optional menu button update
    }

    const info = await api.getWebhookInfo();

    return NextResponse.json({
      ok: true,
      message: "Telegram webhook muvaffaqiyatli ulandi!",
      botUsername: me.username,
      webhookUrl,
      pendingUpdateCount: info.pending_update_count,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[QACHON.UZ] Webhook setup error:", message);
    return NextResponse.json(
      { ok: false, error: `Webhook ulashda xatolik: ${message}` },
      { status: 500 }
    );
  }
}
