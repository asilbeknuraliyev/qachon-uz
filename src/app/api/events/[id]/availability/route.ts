import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import {
  getEventBusyDates,
  getEventById,
  getEventParticipants,
  saveParticipantAvailability,
} from "@/lib/firebase/repository";
import { syncGroupSummaryMessage } from "@/lib/telegram-client";
import { isValidIsoDateForMonth, pad2 } from "@/lib/uzbek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const saveAvailabilitySchema = z.object({
  targetParticipantId: z.string().min(1).max(64).optional(),
  targetParticipantName: z.string().min(1).max(80).optional(),
  busyItems: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().max(120).nullable().optional(),
      })
    )
    .max(31),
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
      { ok: false, error: "So'rov ma'lumotlari noto'g'ri formatda." },
      { status: 400 }
    );
  }

  const parsed = saveAvailabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Kiritilgan kunlar formati noto'g'ri." },
      { status: 400 }
    );
  }

  try {
    const event = await getEventById(eventId);
    if (!event) {
      return NextResponse.json(
        { ok: false, error: "Tadbir topilmadi." },
        { status: 404 }
      );
    }

    if (event.status !== "active") {
      return NextResponse.json(
        {
          ok: false,
          error: "Bu tadbir sanasi allaqachon tasdiqlangan yoki bekor qilingan.",
        },
        { status: 409 }
      );
    }

    const { year, month } = event;
    for (const item of parsed.data.busyItems) {
      if (!isValidIsoDateForMonth(item.date, year, month)) {
        return NextResponse.json(
          {
            ok: false,
            error: `Noto‘g‘ri sana: ${item.date}`,
          },
          { status: 400 }
        );
      }
    }

    const requestedTargetId = parsed.data.targetParticipantId;
    let participantPayload: {
      id: string;
      fullName: string;
      username: string | null;
      isProxy: boolean;
    };

    if (requestedTargetId && requestedTargetId !== auth.user.id) {
      const currentParticipants = await getEventParticipants(eventId);
      const existingProxy = currentParticipants.find(
        (p) => p.id === requestedTargetId && p.isProxy
      );
      if (!existingProxy) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Faqat o‘zingiz yoki qo‘shilgan mehmon kunlarini tahrirlashingiz mumkin.",
          },
          { status: 403 }
        );
      }
      participantPayload = {
        id: existingProxy.id,
        fullName:
          parsed.data.targetParticipantName?.trim() || existingProxy.fullName,
        username: null,
        isProxy: true,
      };
    } else {
      participantPayload = {
        id: auth.user.id,
        fullName: auth.user.fullName,
        username: auth.user.username,
        isProxy: false,
      };
    }

    const monthPrefix = `${year}-${pad2(month)}-`;
    await saveParticipantAvailability(
      eventId,
      participantPayload,
      monthPrefix,
      parsed.data.busyItems.map((item) => ({
        date: item.date,
        reason: item.reason ?? null,
      }))
    );

    const [updatedParticipants, updatedBusyDates] = await Promise.all([
      getEventParticipants(eventId),
      getEventBusyDates(eventId),
    ]);
    const syncResult = await syncGroupSummaryMessage(
      event,
      updatedParticipants,
      updatedBusyDates,
      req.url
    );

    return NextResponse.json({
      ok: true,
      participantId: participantPayload.id,
      groupSynced: syncResult.updated,
      message: "Saqlandi.",
    });
  } catch (error) {
    console.error("[QACHON.UZ] Save availability error:", error);
    return NextResponse.json(
      { ok: false, error: "Ma'lumotlarni saqlashda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
