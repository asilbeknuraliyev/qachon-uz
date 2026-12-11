import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import {
  confirmEventDate,
  getEventFullState,
} from "@/lib/firebase/repository";
import {
  sendConfirmationBroadcast,
  syncGroupSummaryMessage,
} from "@/lib/telegram-client";
import { isValidIsoDateForMonth } from "@/lib/uzbek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const confirmSchema = z.object({
  confirmedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  location: z.string().max(160).nullable().optional(),
  locationUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^https?:\/\/.+/i.test(v),
      "Xarita havolasi https:// yoki http:// bilan boshlanishi kerak."
    ),
});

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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "So'rov ma'lumotlari noto'g'ri." },
      { status: 400 }
    );
  }

  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ||
          "Yakuniy sana yoki joy ma'lumoti noto'g'ri.",
      },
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
          error: "Faqat tadbir tashkilotchisi kunni tasdiqlay oladi.",
        },
        { status: 403 }
      );
    }

    if (
      !isValidIsoDateForMonth(
        parsed.data.confirmedDate,
        state.event.year,
        state.event.month
      )
    ) {
      return NextResponse.json(
        { ok: false, error: "Tanlangan sana joriy oyga tegishli emas." },
        { status: 400 }
      );
    }

    const location = parsed.data.location?.trim() || null;
    const locationUrl = parsed.data.locationUrl ?? null;

    await confirmEventDate(
      eventId,
      parsed.data.confirmedDate,
      location,
      locationUrl
    );

    const updatedState = await getEventFullState(eventId);
    if (updatedState) {
      await Promise.all([
        syncGroupSummaryMessage(
          updatedState.event,
          updatedState.participants,
          updatedState.busyDates,
          req.url
        ),
        sendConfirmationBroadcast(
          updatedState.event,
          parsed.data.confirmedDate,
          location,
          updatedState.participants,
          updatedState.busyDates,
          req.url,
          locationUrl
        ),
      ]);
    }

    return NextResponse.json({
      ok: true,
      confirmedDate: parsed.data.confirmedDate,
      location,
      locationUrl,
      message: "Sana tasdiqlandi va guruhga e'lon qilindi!",
    });
  } catch (error) {
    console.error("[QACHON.UZ] Confirm event error:", error);
    return NextResponse.json(
      { ok: false, error: "Kunni tasdiqlashda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
