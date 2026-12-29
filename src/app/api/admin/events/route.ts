import { NextRequest, NextResponse } from "next/server";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { getFirestoreDb } from "@/lib/firebase/client";

const ADMIN_ID = "185791049";

function verifyAdmin(request: NextRequest): boolean {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;
  const token = auth.slice(7);
  return token === ADMIN_ID;
}

export async function GET(request: NextRequest) {
  try {
    if (!verifyAdmin(request)) {
      return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "5"), 50);
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

    const db = getFirestoreDb();
    const q = query(collection(db, "events"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    const startIdx = (page - 1) * limit;
    const endIdx = startIdx + limit;
    const pageEvents = snapshot.docs.slice(startIdx, endIdx);

    const events = await Promise.all(
      pageEvents.map(async (doc) => {
        const data = doc.data();
        const participantsSnap = await getDocs(
          collection(db, `events/${doc.id}/participants`)
        );
        const busyDatesSnap = await getDocs(
          collection(db, `events/${doc.id}/busyDates`)
        );

        return {
          id: doc.id,
          title: data.title || "—",
          status: data.status || "active",
          month: data.month || 1,
          year: data.year || new Date().getFullYear(),
          createdBy: data.createdByName || "—",
          participants: participantsSnap.size,
          busyDates: busyDatesSnap.size,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        };
      })
    );

    return NextResponse.json({
      events,
      pagination: {
        page,
        pageSize: limit,
        total: snapshot.docs.length,
        totalPages: Math.ceil(snapshot.docs.length / limit),
      },
    });
  } catch (error) {
    console.error("Admin events error:", error);
    return NextResponse.json({ error: "Xatolik" }, { status: 500 });
  }
}
