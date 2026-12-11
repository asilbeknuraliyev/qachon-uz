import { NextResponse } from "next/server";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import {
  getEventFullState,
  recordEventNudge,
} from "@/lib/firebase/repository";
import { sendNudgeReminder } from "@/lib/telegram-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NUDGE_COOLDOWN_MS = 3 * 60 * 60 * 1000; // 3 hours

function formatRemainingUzbek(remainingMs: number): string {
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) {
    return `${hours} soat ${minutes} daqiqa`;
  }
  if (hours > 0) {
    return `${hours} soat`;
  }
  return `${minutes} daqiqa`;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticateTelegramRequest(req);
  if (!auth.ok) return auth.response;

  const { id: eventId } = await context.params;
  if (!eventId || eventId.length > 64) {
    return NextResponse.json(
      { ok: false, error: "Tadbir identifikatori noto'g'ri." },
      { status: 400 }
    );
  }

  try {
    const state = await getEventFullState(eventId);
    if (!state) {
      return NextResponse.json(
        { ok: false, error: "Tadbir topilmadi." },
        { status: 404 }
      );
    }

    if (state.event.createdBy !== auth.user.id) {
      return NextResponse.json(
        {
          ok: false,
          error: "Faqat tadbir tashkilotchisi guruhga eslatma yubora oladi.",
        },
        { status: 403 }
      );
    }

    if (state.event.status !== "active") {
      return NextResponse.json(
        { ok: false, error: "Tasdiqlangan tadbirga eslatma yuborib bo'lmaydi." },
        { status: 409 }
      );
    }

    if (state.event.lastNudgeAt) {
      const elapsed = Date.now() - new Date(state.event.lastNudgeAt).getTime();
      if (Number.isFinite(elapsed) && elapsed < NUDGE_COOLDOWN_MS) {
        const remaining = NUDGE_COOLDOWN_MS - elapsed;
        return NextResponse.json(
          {
            ok: false,
            error: `Eslatma har 3 soatda bir marta yuboriladi. Yana ${formatRemainingUzbek(remaining)} kuting.`,
            retryAfterMs: remaining,
          },
          { status: 429 }
        );
      }
    }

    const result = await sendNudgeReminder(
      state.event,
      state.participants.length,
      req.url
    );

    if (!result.sent) {
      return NextResponse.json(
        {
          ok: false,
          error: "Guruhga eslatma yuborib bo'lmadi. Bot guruhda faol ekanligini tekshiring.",
        },
        { status: 502 }
      );
    }

    await recordEventNudge(eventId);

    return NextResponse.json({
      ok: true,
      message: "Guruhga muloyim eslatma yuborildi!",
    });
  } catch (error) {
    console.error("[QACHON.UZ] Nudge error:", error);
    return NextResponse.json(
      { ok: false, error: "Eslatma yuborishda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
