import type {
  BusyDateDocument,
  BusyEntryDetail,
  DayAvailabilityLevel,
  DaySummary,
  ParticipantDocument,
} from "@/types/event";
import {
  getDaysCountInMonth,
  getMondayFirstWeekday,
  getTashkentToday,
  toIsoDate,
} from "./uzbek";

export function computeDaySummaries(
  year: number,
  month: number,
  participants: ParticipantDocument[],
  busyDates: BusyDateDocument[],
  todayIso: string = getTashkentToday().iso
): DaySummary[] {
  const participantMap = new Map<string, ParticipantDocument>();
  for (const participant of participants) {
    participantMap.set(participant.id, participant);
  }

  const busyByDate = new Map<string, BusyEntryDetail[]>();
  const seenPairs = new Set<string>();

  for (const busy of busyDates) {
    const participant = participantMap.get(busy.participantId);
    if (!participant) continue;
    const pairKey = `${busy.participantId}_${busy.date}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);

    const list = busyByDate.get(busy.date) ?? [];
    list.push({
      participantId: participant.id,
      fullName: participant.fullName,
      username: participant.username,
      isProxy: participant.isProxy,
      reason: busy.reason ?? null,
    });
    busyByDate.set(busy.date, list);
  }

  const totalParticipants = participants.length;
  const daysInMonth = getDaysCountInMonth(year, month);
  const summaries: DaySummary[] = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = toIsoDate(year, month, day);
    const weekdayIndex = getMondayFirstWeekday(year, month, day);
    const isWeekend = weekdayIndex === 5 || weekdayIndex === 6;
    const busyEntries = (busyByDate.get(date) ?? []).sort((a, b) =>
      a.fullName.localeCompare(b.fullName, "uz")
    );
    const busyCount = busyEntries.length;
    const freeCount = Math.max(0, totalParticipants - busyCount);

    let level: DayAvailabilityLevel = "all_free";
    if (totalParticipants > 0) {
      if (busyCount === 0) {
        level = "all_free";
      } else if (
        freeCount >= Math.ceil(totalParticipants * 0.65) ||
        (totalParticipants >= 2 && busyCount === 1)
      ) {
        level = "mostly_free";
      } else {
        level = "busy";
      }
    }

    summaries.push({
      date,
      day,
      weekdayIndex,
      isWeekend,
      isToday: date === todayIso,
      isPast: date < todayIso,
      busyEntries,
      busyCount,
      freeCount,
      totalParticipants,
      level,
    });
  }

  return summaries;
}

export function getTopBestDates(
  daySummaries: DaySummary[],
  limit: number = 3
): DaySummary[] {
  if (daySummaries.length === 0) return [];

  const upcoming = daySummaries.filter((d) => !d.isPast);
  const pool = upcoming.length > 0 ? upcoming : daySummaries;

  return [...pool]
    .sort((a, b) => {
      // 1. Fewest busy people first (most free people)
      if (a.busyCount !== b.busyCount) {
        return a.busyCount - b.busyCount;
      }
      // 2. Prefer weekends (Shanba/Yakshanba) for group gatherings
      if (a.isWeekend !== b.isWeekend) {
        return a.isWeekend ? -1 : 1;
      }
      // 3. Earlier date first
      return a.date.localeCompare(b.date);
    })
    .slice(0, limit);
}

export function buildCalendarMatrix(
  year: number,
  month: number,
  summaries: DaySummary[]
): Array<DaySummary | null> {
  const firstWeekday = getMondayFirstWeekday(year, month, 1);
  const cells: Array<DaySummary | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (const summary of summaries) {
    cells.push(summary);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}
