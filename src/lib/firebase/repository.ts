import crypto from "crypto";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import type {
  BusyDateDocument,
  EventDocument,
  EventStatus,
  ParticipantDocument,
  VenueDocument,
} from "@/types/event";
import { getTashkentToday } from "../uzbek";
import { getFirestoreDb } from "./client";

function timestampToIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === "string") return value;
  return null;
}

export function mapEventDoc(
  id: string,
  data: Record<string, unknown>
): EventDocument {
  return {
    id,
    chatId: Number(data.chatId ?? 0),
    messageId: typeof data.messageId === "number" ? data.messageId : null,
    title: String(data.title ?? "Yangi uchrashuv"),
    month: Number(data.month ?? getTashkentToday().month),
    year: Number(data.year ?? getTashkentToday().year),
    createdBy: String(data.createdBy ?? ""),
    createdByName: String(data.createdByName ?? "Tashkilotchi"),
    status: (data.status as EventStatus) ?? "active",
    confirmedDate:
      typeof data.confirmedDate === "string" ? data.confirmedDate : null,
    location: typeof data.location === "string" ? data.location : null,
    locationUrl:
      typeof data.locationUrl === "string" ? data.locationUrl : null,
    lastNudgeAt: timestampToIso(data.lastNudgeAt),
    createdAt: timestampToIso(data.createdAt),
  };
}

export function mapParticipantDoc(
  id: string,
  data: Record<string, unknown>
): ParticipantDocument {
  return {
    id,
    fullName: String(data.fullName ?? "Ishtirokchi"),
    username: typeof data.username === "string" ? data.username : null,
    isProxy: Boolean(data.isProxy),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export function mapBusyDateDoc(
  id: string,
  data: Record<string, unknown>
): BusyDateDocument {
  return {
    id,
    participantId: String(data.participantId ?? ""),
    date: String(data.date ?? ""),
    reason: typeof data.reason === "string" ? data.reason : null,
  };
}

export function mapVenueDoc(
  id: string,
  data: Record<string, unknown>
): VenueDocument {
  const rawVoters = Array.isArray(data.voterIds) ? data.voterIds : [];
  const voterIds = rawVoters
    .filter((v): v is string => typeof v === "string" && v.length > 0)
    .slice(0, 200);
  return {
    id,
    name: String(data.name ?? "Joy"),
    mapUrl: typeof data.mapUrl === "string" ? data.mapUrl : null,
    suggestedBy: String(data.suggestedBy ?? ""),
    suggestedByName: String(data.suggestedByName ?? "Ishtirokchi"),
    voterIds,
    createdAt: timestampToIso(data.createdAt),
  };
}

export interface CreateEventInput {
  chatId: number;
  title: string;
  month: number;
  year: number;
  createdBy: string;
  createdByName: string;
}

export async function createEvent(
  input: CreateEventInput
): Promise<EventDocument> {
  const db = getFirestoreDb();
  const payload = {
    chatId: input.chatId,
    messageId: null,
    title: input.title.trim().slice(0, 100) || "Yangi uchrashuv",
    month: input.month,
    year: input.year,
    createdBy: input.createdBy,
    createdByName: input.createdByName.trim().slice(0, 80) || "Tashkilotchi",
    status: "active" as EventStatus,
    confirmedDate: null,
    location: null,
    locationUrl: null,
    lastNudgeAt: null,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, "events"), payload);
  return {
    id: ref.id,
    chatId: payload.chatId,
    messageId: null,
    title: payload.title,
    month: payload.month,
    year: payload.year,
    createdBy: payload.createdBy,
    createdByName: payload.createdByName,
    status: "active",
    confirmedDate: null,
    location: null,
    locationUrl: null,
    lastNudgeAt: null,
    createdAt: new Date().toISOString(),
  };
}

export async function setEventMessageId(
  eventId: string,
  messageId: number
): Promise<void> {
  const db = getFirestoreDb();
  await updateDoc(doc(db, "events", eventId), { messageId });
}

export async function getEventById(
  eventId: string
): Promise<EventDocument | null> {
  const db = getFirestoreDb();
  const snap = await getDoc(doc(db, "events", eventId));
  if (!snap.exists()) return null;
  return mapEventDoc(snap.id, snap.data() as Record<string, unknown>);
}

export async function getEventParticipants(
  eventId: string
): Promise<ParticipantDocument[]> {
  const db = getFirestoreDb();
  const snap = await getDocs(collection(db, "events", eventId, "participants"));
  return snap.docs
    .map((d) => mapParticipantDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "uz"));
}

export async function getEventBusyDates(
  eventId: string
): Promise<BusyDateDocument[]> {
  const db = getFirestoreDb();
  const snap = await getDocs(collection(db, "events", eventId, "busyDates"));
  return snap.docs.map((d) =>
    mapBusyDateDoc(d.id, d.data() as Record<string, unknown>)
  );
}

export async function getEventVenues(
  eventId: string
): Promise<VenueDocument[]> {
  const db = getFirestoreDb();
  const snap = await getDocs(collection(db, "events", eventId, "venues"));
  return snap.docs
    .map((d) => mapVenueDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => {
      if (b.voterIds.length !== a.voterIds.length) {
        return b.voterIds.length - a.voterIds.length;
      }
      return a.name.localeCompare(b.name, "uz");
    });
}

export async function getEventFullState(eventId: string): Promise<{
  event: EventDocument;
  participants: ParticipantDocument[];
  busyDates: BusyDateDocument[];
  venues: VenueDocument[];
} | null> {
  const event = await getEventById(eventId);
  if (!event) return null;

  const [participants, busyDates, venues] = await Promise.all([
    getEventParticipants(eventId),
    getEventBusyDates(eventId),
    getEventVenues(eventId),
  ]);

  return { event, participants, busyDates, venues };
}

export interface BusyItemInput {
  date: string; // YYYY-MM-DD
  reason: string | null;
}

export async function saveParticipantAvailability(
  eventId: string,
  participant: {
    id: string;
    fullName: string;
    username: string | null;
    isProxy: boolean;
  },
  monthPrefix: string, // "YYYY-MM-"
  busyItems: BusyItemInput[]
): Promise<void> {
  const db = getFirestoreDb();
  const batch = writeBatch(db);

  // 1. Upsert participant record
  const participantRef = doc(
    db,
    "events",
    eventId,
    "participants",
    participant.id
  );
  batch.set(
    participantRef,
    {
      fullName: participant.fullName.trim().slice(0, 80),
      username: participant.username ? participant.username.slice(0, 64) : null,
      isProxy: participant.isProxy,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  // 2. Fetch existing busyDates for this participant so unchecked dates in current month are deleted cleanly
  const existingSnap = await getDocs(
    query(
      collection(db, "events", eventId, "busyDates"),
      where("participantId", "==", participant.id)
    )
  );

  const nextDatesMap = new Map<string, string | null>();
  for (const item of busyItems) {
    if (item.date.startsWith(monthPrefix)) {
      const cleanedReason = item.reason
        ? item.reason.trim().slice(0, 120)
        : null;
      nextDatesMap.set(item.date, cleanedReason || null);
    }
  }

  for (const existingDoc of existingSnap.docs) {
    const existingData = existingDoc.data() as { date?: string };
    const existingDate = existingData.date ?? "";
    if (
      existingDate.startsWith(monthPrefix) &&
      !nextDatesMap.has(existingDate)
    ) {
      batch.delete(existingDoc.ref);
    }
  }

  // 3. Upsert checked busyDates with deterministic ID `${participantId}_${date}`
  for (const [date, reason] of nextDatesMap.entries()) {
    const busyId = `${participant.id}_${date}`;
    const busyRef = doc(db, "events", eventId, "busyDates", busyId);
    batch.set(busyRef, {
      participantId: participant.id,
      date,
      reason,
    });
  }

  await batch.commit();
}

export async function addProxyParticipant(
  eventId: string,
  fullName: string,
  monthPrefix: string,
  busyItems: BusyItemInput[] = []
): Promise<ParticipantDocument> {
  const proxyId = `proxy_${crypto.randomBytes(6).toString("hex")}`;
  const cleanedName = fullName.trim().slice(0, 80);

  await saveParticipantAvailability(
    eventId,
    {
      id: proxyId,
      fullName: cleanedName,
      username: null,
      isProxy: true,
    },
    monthPrefix,
    busyItems
  );

  return {
    id: proxyId,
    fullName: cleanedName,
    username: null,
    isProxy: true,
    updatedAt: new Date().toISOString(),
  };
}

export async function suggestVenue(
  eventId: string,
  input: {
    name: string;
    mapUrl: string | null;
    suggestedBy: string;
    suggestedByName: string;
  }
): Promise<VenueDocument> {
  const db = getFirestoreDb();
  const cleanedName = input.name.trim().slice(0, 100);
  const cleanedUrl = input.mapUrl ? input.mapUrl.trim().slice(0, 500) : null;
  const cleanedSuggester = input.suggestedByName.trim().slice(0, 80) || "Ishtirokchi";

  const payload = {
    name: cleanedName,
    mapUrl: cleanedUrl || null,
    suggestedBy: input.suggestedBy,
    suggestedByName: cleanedSuggester,
    voterIds: [input.suggestedBy],
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, "events", eventId, "venues"), payload);
  return {
    id: ref.id,
    name: cleanedName,
    mapUrl: cleanedUrl || null,
    suggestedBy: input.suggestedBy,
    suggestedByName: cleanedSuggester,
    voterIds: [input.suggestedBy],
    createdAt: new Date().toISOString(),
  };
}

export async function toggleVenueVote(
  eventId: string,
  venueId: string,
  voterId: string
): Promise<{ voted: boolean; voteCount: number }> {
  const db = getFirestoreDb();
  const venueRef = doc(db, "events", eventId, "venues", venueId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(venueRef);
    if (!snap.exists()) {
      throw new Error("VENUE_NOT_FOUND");
    }
    const data = snap.data() as { voterIds?: unknown };
    const existing = Array.isArray(data.voterIds)
      ? data.voterIds.filter((id): id is string => typeof id === "string")
      : [];

    const hasVoted = existing.includes(voterId);
    const nextVoters = hasVoted
      ? existing.filter((id) => id !== voterId)
      : [...existing, voterId].slice(0, 200);

    tx.update(venueRef, { voterIds: nextVoters });
    return { voted: !hasVoted, voteCount: nextVoters.length };
  });
}

export async function recordEventNudge(eventId: string): Promise<void> {
  const db = getFirestoreDb();
  await updateDoc(doc(db, "events", eventId), {
    lastNudgeAt: serverTimestamp(),
  });
}

export async function updateEventMonth(
  eventId: string,
  year: number,
  month: number
): Promise<void> {
  const db = getFirestoreDb();
  await updateDoc(doc(db, "events", eventId), {
    year,
    month,
  });
}

export async function confirmEventDate(
  eventId: string,
  confirmedDate: string,
  location: string | null,
  locationUrl: string | null = null
): Promise<void> {
  const db = getFirestoreDb();
  const cleanedLocation = location ? location.trim().slice(0, 160) : null;
  const cleanedUrl = locationUrl ? locationUrl.trim().slice(0, 500) : null;
  await updateDoc(doc(db, "events", eventId), {
    status: "confirmed",
    confirmedDate,
    location: cleanedLocation || null,
    locationUrl: cleanedUrl || null,
  });
}

export async function reopenEvent(eventId: string): Promise<void> {
  const db = getFirestoreDb();
  await updateDoc(doc(db, "events", eventId), {
    status: "active",
    confirmedDate: null,
  });
}
