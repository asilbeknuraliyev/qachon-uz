import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import {
  addProxyParticipant,
  getEventBusyDates,
  getEventById,
  getEventParticipants,
} from "@/lib/firebase/repository";
import { syncGroupSummaryMessage } from "@/lib/telegram-client";
import { isValidIsoDateForMonth, pad2 } from "@/lib/uzbek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const addProxySchema = z.object({
  fullName: z.string().trim().min(2, "Ism kamida 2 ta harfdan iborat bo'lsin.").max(80),
  busyItems: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().max(120).nullable().optional(),
      })
    )
    .max(31)
    .optional()
    .default([]),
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

  const parsed = addProxySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ||
          "Ishtirokchi ismini to'g'ri kiriting.",
      },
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
        { ok: false, error: "Tasdiqlangan tadbirga yangi odam qo‘shib bo‘lmaydi." },
        { status: 409 }
      );
    }

    const { year, month } = event;
    for (const item of parsed.data.busyItems) {
      if (!isValidIsoDateForMonth(item.date, year, month)) {
        return NextResponse.json(
          { ok: false, error: `Noto‘g‘ri sana: ${item.date}` },
          { status: 400 }
        );
      }
    }

    const monthPrefix = `${year}-${pad2(month)}-`;
    const participant = await addProxyParticipant(
      eventId,
      parsed.data.fullName,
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
    await syncGroupSummaryMessage(
      event,
      updatedParticipants,
      updatedBusyDates,
      req.url
    );

    return NextResponse.json({
      ok: true,
      participant,
      message: `${participant.fullName} qo‘shildi.`,
    });
  } catch (error) {
    console.error("[QACHON.UZ] Add proxy participant error:", error);
    return NextResponse.json(
      { ok: false, error: "Ishtirokchi qo'shishda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
