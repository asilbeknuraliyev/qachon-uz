import { NextResponse } from "next/server";
import { authenticateTelegramRequest } from "@/lib/api-auth";
import { getEventById, toggleVenueVote } from "@/lib/firebase/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string; venueId: string }> }
) {
  const auth = authenticateTelegramRequest(req);
  if (!auth.ok) return auth.response;

  const { id: eventId, venueId } = await context.params;
  if (!eventId || !venueId || eventId.length > 64 || venueId.length > 64) {
    return NextResponse.json(
      { ok: false, error: "Identifikator noto'g'ri." },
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
        { ok: false, error: "Tasdiqlangan tadbirda ovoz berish yakunlangan." },
        { status: 409 }
      );
    }

    const result = await toggleVenueVote(eventId, venueId, auth.user.id);
    return NextResponse.json({
      ok: true,
      voted: result.voted,
      voteCount: result.voteCount,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "VENUE_NOT_FOUND") {
      return NextResponse.json(
        { ok: false, error: "Bunday joy topilmadi." },
        { status: 404 }
      );
    }
    console.error("[QACHON.UZ] Venue vote error:", error);
    return NextResponse.json(
      { ok: false, error: "Ovoz berishda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
