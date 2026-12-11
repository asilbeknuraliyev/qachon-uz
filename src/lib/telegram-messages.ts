import type {
  BusyDateDocument,
  EventDocument,
  ParticipantDocument,
  VenueDocument,
} from "@/types/event";
import { computeDaySummaries, getTopBestDates } from "./schedule";
import {
  formatUzbekDate,
  formatUzbekDateWithWeekday,
  formatUzbekMonthYear,
  UZBEK_WEEKDAYS_SHORT,
} from "./uzbek";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildViralFooter(botUsername?: string | null): string {
  const cleanUsername = botUsername?.replace(/^@/, "").trim();
  if (cleanUsername) {
    return `<a href="https://t.me/${escapeHtml(cleanUsername)}">QACHON.UZ</a> orqali kelishildi`;
  }
  return "QACHON.UZ orqali kelishildi";
}

export function buildStartPrivateMessage(): string {
  return [
    "<b>QACHON.UZ</b> — guruhda uchrashuv kunini tez kelishish vositasi.",
    "",
    "1. Botni Telegram guruhingizga qo‘shing.",
    "2. Guruhda <code>/yangi Dekabr gashtagi</code> deb yozing.",
    "3. A’zolar band kunlarini belgilaydi — hamma bo‘sh kunlar avtomatik chiqadi.",
    "",
    "Boshlash uchun pastdagi tugmani bosing.",
  ].join("\n");
}

export function buildGroupSummaryMessage(
  event: EventDocument,
  participants: ParticipantDocument[],
  busyDates: BusyDateDocument[],
  botUsername?: string | null
): string {
  const monthLabel = formatUzbekMonthYear(event.month, event.year);
  const total = participants.length;
  const summaries = computeDaySummaries(
    event.year,
    event.month,
    participants,
    busyDates
  );
  const topDates = getTopBestDates(summaries, 3);
  const footer = buildViralFooter(botUsername);

  if (event.status === "confirmed" && event.confirmedDate) {
    const lines = [
      `<b>${escapeHtml(event.title)}</b>`,
      `Sana tasdiqlandi · ${total} kishi`,
      "",
      `<b>Sana:</b> ${escapeHtml(formatUzbekDateWithWeekday(event.confirmedDate))}`,
    ];
    if (event.location) {
      const locHtml = event.locationUrl
        ? `<a href="${escapeHtml(event.locationUrl)}">${escapeHtml(event.location)}</a>`
        : escapeHtml(event.location);
      lines.push(`<b>Joy:</b> ${locHtml}`);
    }
    lines.push("", footer);
    return lines.join("\n");
  }

  if (total === 0) {
    return [
      `<b>${escapeHtml(event.title)}</b>`,
      `${escapeHtml(monthLabel)} · Hali hech kim belgilamadi`,
      "",
      "Faqat band kunlaringizni belgilang — eng qulay sanalar shu xabarda yangilanadi.",
      "",
      footer,
    ].join("\n");
  }

  const lines: string[] = [
    `<b>${escapeHtml(event.title)}</b>`,
    `${escapeHtml(monthLabel)} · ${total} kishi belgiladi`,
    "",
  ];

  for (const day of topDates) {
    const weekday = UZBEK_WEEKDAYS_SHORT[day.weekdayIndex];
    const dateLabel = `${formatUzbekDate(day.date)} (${weekday})`;
    if (day.busyCount === 0) {
      lines.push(`🟢 <b>${dateLabel}</b> — Hamma bo‘sh (${day.freeCount}/${total})`);
    } else if (day.level === "mostly_free") {
      lines.push(
        `🟡 <b>${dateLabel}</b> — ${day.freeCount}/${total} bo‘sh (${day.busyCount} band)`
      );
    } else {
      lines.push(
        `🟡 <b>${dateLabel}</b> — ${day.freeCount}/${total} bo‘sh (${day.busyCount} band)`
      );
    }
  }

  lines.push("", footer);
  return lines.join("\n");
}

export function buildConfirmationBroadcastMessage(
  event: EventDocument,
  confirmedDate: string,
  location: string | null,
  participants: ParticipantDocument[],
  busyDates: BusyDateDocument[],
  options: { locationUrl?: string | null; botUsername?: string | null } = {}
): string {
  const busyOnDateIds = new Set(
    busyDates
      .filter((b) => b.date === confirmedDate)
      .map((b) => b.participantId)
  );

  const freePeople = participants.filter((p) => !busyOnDateIds.has(p.id));
  const busyPeople = participants.filter((p) => busyOnDateIds.has(p.id));

  const lines: string[] = [
    `<b>Sana tasdiqlandi — ${escapeHtml(event.title)}</b>`,
    "",
    `<b>Sana:</b> ${escapeHtml(formatUzbekDateWithWeekday(confirmedDate))}`,
  ];

  if (location && location.trim()) {
    const locText = escapeHtml(location.trim());
    const locHtml = options.locationUrl
      ? `<a href="${escapeHtml(options.locationUrl)}">${locText}</a>`
      : locText;
    lines.push(`<b>Joy va vaqt:</b> ${locHtml}`);
  }

  if (participants.length > 0) {
    lines.push(
      "",
      `🟢 <b>Qatnasha oladiganlar (${freePeople.length}/${participants.length}):</b>`
    );
    if (freePeople.length > 0) {
      const names = freePeople
        .slice(0, 20)
        .map((p) => escapeHtml(p.fullName))
        .join(", ");
      lines.push(
        freePeople.length > 20
          ? `${names} va yana ${freePeople.length - 20} kishi`
          : names
      );
    } else {
      lines.push("—");
    }

    if (busyPeople.length > 0) {
      lines.push(
        "",
        `<b>Bandlar (${busyPeople.length}):</b> ${busyPeople
          .slice(0, 10)
          .map((p) => escapeHtml(p.fullName))
          .join(", ")}`
      );
    }
  }

  lines.push("", buildViralFooter(options.botUsername));
  return lines.join("\n");
}

export function buildNudgeMessage(
  event: EventDocument,
  participantCount: number,
  botUsername?: string | null
): string {
  const countPhrase =
    participantCount === 0
      ? "Hozircha hali hech kim kunini kiritmadi."
      : `Hozircha <b>${participantCount} kishi</b> o‘z kunini kiritdi.`;

  return [
    `<b>${escapeHtml(event.title)}</b>`,
    "",
    `Hali hamma belgilamadi. ${countPhrase} Qolganlar ham 5 soniya ajratib band kunlaringizni belgilab qo‘ying.`,
    "",
    buildViralFooter(botUsername),
  ].join("\n");
}

export function buildShareableSummaryText(
  event: EventDocument,
  participants: ParticipantDocument[],
  busyDates: BusyDateDocument[],
  venues: VenueDocument[] = []
): string {
  const total = participants.length;

  if (event.status === "confirmed" && event.confirmedDate) {
    const busyIds = new Set(
      busyDates
        .filter((b) => b.date === event.confirmedDate)
        .map((b) => b.participantId)
    );
    const freePeople = participants.filter((p) => !busyIds.has(p.id));
    const lines = [
      `${event.title} — Rasmiy taklifnoma`,
      `Sana: ${formatUzbekDateWithWeekday(event.confirmedDate)}`,
    ];
    if (event.location) {
      lines.push(`Joy va vaqt: ${event.location}`);
    }
    if (event.locationUrl) {
      lines.push(`Xarita: ${event.locationUrl}`);
    }
    if (total > 0) {
      lines.push(
        `Qatnashadiganlar (${freePeople.length}/${total}): ${
          freePeople.map((p) => p.fullName).join(", ") || "—"
        }`
      );
    }
    lines.push("", "QACHON.UZ orqali kelishildi");
    return lines.join("\n");
  }

  const summaries = computeDaySummaries(
    event.year,
    event.month,
    participants,
    busyDates
  );
  const topDates = getTopBestDates(summaries, 3);
  const topVenue = [...venues].sort(
    (a, b) => b.voterIds.length - a.voterIds.length
  )[0];

  const lines = [
    `${event.title} (${formatUzbekMonthYear(event.month, event.year)})`,
    `${total} kishi belgiladi`,
    "",
  ];

  if (total > 0) {
    for (const day of topDates) {
      const weekday = UZBEK_WEEKDAYS_SHORT[day.weekdayIndex];
      const dot = day.busyCount === 0 ? "🟢" : "🟡";
      const statusText =
        day.busyCount === 0
          ? `Hamma bo‘sh (${day.freeCount}/${total})`
          : `${day.freeCount}/${total} bo‘sh (${day.busyCount} band)`;
      lines.push(
        `${dot} ${formatUzbekDate(day.date)} (${weekday}) — ${statusText}`
      );
    }
  } else {
    lines.push("Hali hech kim belgilamadi.");
  }

  if (topVenue) {
    lines.push(
      "",
      `Eng ko‘p ovoz olgan joy: ${topVenue.name} (${topVenue.voterIds.length} ovoz)`
    );
  }

  lines.push("", "QACHON.UZ orqali kelishildi");
  return lines.join("\n");
}
