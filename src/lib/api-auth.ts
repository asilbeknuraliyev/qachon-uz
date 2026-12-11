import { NextResponse } from "next/server";
import type { TelegramUserInfo } from "@/types/event";
import { verifyTelegramInitData } from "./telegram-auth";

export type AuthCheckResult =
  | { ok: true; user: TelegramUserInfo }
  | { ok: false; response: NextResponse };

export function authenticateTelegramRequest(req: Request): AuthCheckResult {
  const initData = req.headers.get("x-telegram-init-data") || "";
  const botToken = process.env.TELEGRAM_BOT_TOKEN || "";

  const verified = verifyTelegramInitData(initData, botToken);
  if (!verified.valid) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error:
            verified.error ||
            "Ilovani faqat Telegram ichidan ochib saqlash mumkin.",
        },
        { status: 401 }
      ),
    };
  }

  return { ok: true, user: verified.user };
}
