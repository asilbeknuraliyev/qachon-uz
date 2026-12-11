import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import {
  getEventFullState,
  updateEventMonth,
} from "@/lib/firebase/repository";
import { syncGroupSummaryMessage } from "@/lib/telegram-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateMonthSchema = z.object({
  year: z.number().int().min(2024).max(2100),
  month: z.number().int().min(1).max(12),
});

export async function PATCH(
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "So'rov ma'lumotlari noto'g'ri." },
      { status: 400 }
    );
  }

  const parsed = updateMonthSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Oy yoki yil qiymati noto'g'ri." },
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
          error: "Faqat tadbir tashkilotchisi oyni o'zgartira oladi.",
        },
        { status: 403 }
      );
    }

    if (state.event.status !== "active") {
      return NextResponse.json(
        { ok: false, error: "Tasdiqlangan tadbir oyini o'zgartirib bo'lmaydi." },
        { status: 409 }
      );
    }

    await updateEventMonth(eventId, parsed.data.year, parsed.data.month);

    const updatedState = await getEventFullState(eventId);
    if (updatedState) {
      await syncGroupSummaryMessage(
        updatedState.event,
        updatedState.participants,
        updatedState.busyDates,
        req.url
      );
    }

    return NextResponse.json({
      ok: true,
      year: parsed.data.year,
      month: parsed.data.month,
    });
  } catch (error) {
    console.error("[QACHON.UZ] Update month error:", error);
    return NextResponse.json(
      { ok: false, error: "Oyni yangilashda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
