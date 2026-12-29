import { NextRequest, NextResponse } from "next/server";
import { collection, getDocs } from "firebase/firestore";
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
    const type = searchParams.get("type") || "all";

    const db = getFirestoreDb();
    const result: any = {};

    if (type === "events" || type === "all") {
      const eventsDocs = await getDocs(collection(db, "events"));
      const events = [];

      for (const eventDoc of eventsDocs.docs) {
        const eventData = eventDoc.data();
        
        // Participantlar
        const participantsDocs = await getDocs(
          collection(db, `events/${eventDoc.id}/participants`)
        );
        const participants = participantsDocs.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        // Band kunlar
        const busyDatesDocs = await getDocs(
          collection(db, `events/${eventDoc.id}/busyDates`)
        );
        const busyDates = busyDatesDocs.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        events.push({
          id: eventDoc.id,
          ...eventData,
          participants,
          busyDates,
          createdAt: eventData.createdAt?.toDate?.()?.toISOString() || null,
        });
      }

      result.events = events;
    }

    if (type === "users" || type === "all") {
      const eventsDocs = await getDocs(collection(db, "events"));
      const userMap = new Map<string, any>();

      for (const eventDoc of eventsDocs.docs) {
        const participantsDocs = await getDocs(
          collection(db, `events/${eventDoc.id}/participants`)
        );

        participantsDocs.forEach((doc) => {
          const userData = doc.data();
          if (!userMap.has(doc.id)) {
            userMap.set(doc.id, {
              id: doc.id,
              fullName: userData.fullName || "—",
              username: userData.username || null,
              isProxy: userData.isProxy || false,
              eventCount: 1,
              lastActivity: userData.updatedAt?.toDate?.()?.toISOString() || null,
            });
          } else {
            const existing = userMap.get(doc.id);
            existing.eventCount += 1;
          }
        });
      }

      result.users = Array.from(userMap.values());
    }

    if (type === "stats" || type === "all") {
      const eventsDocs = await getDocs(collection(db, "events"));
      let activeCount = 0;
      const eventsByMonth = Array(12).fill(0);
      const userSet = new Set<string>();
      const chatSet = new Set<number>();
      const currentYear = new Date().getFullYear();

      for (const eventDoc of eventsDocs.docs) {
        const eventData = eventDoc.data();

        if (eventData.status === "active") activeCount++;
        if (eventData.chatId) chatSet.add(eventData.chatId);

        if (eventData.year === currentYear && eventData.month >= 1 && eventData.month <= 12) {
          eventsByMonth[eventData.month - 1]++;
        }

        const participantsDocs = await getDocs(
          collection(db, `events/${eventDoc.id}/participants`)
        );
        participantsDocs.forEach((doc) => userSet.add(doc.id));
      }

      result.stats = {
        totalEvents: eventsDocs.size,
        activeEvents: activeCount,
        totalParticipants: userSet.size,
        totalChats: chatSet.size,
        eventsByMonth,
        exportedAt: new Date().toISOString(),
      };
    }

    const filename = `qachon-uz-${type}-${new Date().toISOString().split("T")[0]}.json`;

    return new NextResponse(JSON.stringify(result, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json({ error: "Xatolik" }, { status: 500 });
  }
}
