import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import { getEventById, suggestVenue } from "@/lib/firebase/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const suggestVenueSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Joy nomi kamida 2 ta harfdan iborat bo'lsin.")
    .max(100, "Joy nomi juda uzun."),
  mapUrl: z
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

  const parsed = suggestVenueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ||
          "Joy ma'lumotlarini to'g'ri kiriting.",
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
        { ok: false, error: "Tasdiqlangan tadbirga yangi joy qo'shib bo'lmaydi." },
        { status: 409 }
      );
    }

    const venue = await suggestVenue(eventId, {
      name: parsed.data.name,
      mapUrl: parsed.data.mapUrl,
      suggestedBy: auth.user.id,
      suggestedByName: auth.user.fullName,
    });

    return NextResponse.json({
      ok: true,
      venue,
      message: `"${venue.name}" joy takliflariga qo'shildi!`,
    });
  } catch (error) {
    console.error("[QACHON.UZ] Suggest venue error:", error);
    return NextResponse.json(
      { ok: false, error: "Joy qo'shishda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
