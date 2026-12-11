import type { EventDocument, ParticipantDocument } from "@/types/event";
import { pad2, parseIsoDate } from "./uzbek";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad2(date.getUTCMonth() + 1)}` +
    `${pad2(date.getUTCDate())}T` +
    `${pad2(date.getUTCHours())}` +
    `${pad2(date.getUTCMinutes())}` +
    `${pad2(date.getUTCSeconds())}Z`
  );
}

/**
 * Extracts HH:MM time (e.g. "19:00", "18:30") from location string if provided.
 */
export function extractTimeFromText(
  text: string | null
): { hour: number; minute: number } | null {
  if (!text) return null;
  const match = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (!match) return null;
  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
}

/**
 * Generates a standards-compliant RFC 5545 .ics calendar payload.
 * Uses Asia/Tashkent (UTC+5) offset when an explicit time is detected,
 * otherwise creates a clean all-day calendar event.
 */
export function generateEventIcs(
  event: EventDocument,
  freeAttendees: ParticipantDocument[],
  now: Date = new Date()
): string {
  if (!event.confirmedDate) {
    throw new Error("Yakuniy sana tasdiqlanmagan.");
  }

  const { year, month, day } = parseIsoDate(event.confirmedDate);
  const detectedTime = extractTimeFromText(event.location);
  const dtStamp = formatUtcStamp(now);
  const uid = `qachon-${event.id}-${event.confirmedDate}@qachon.uz`;

  let dtStartLine: string;
  let dtEndLine: string;

  if (detectedTime) {
    // Convert Asia/Tashkent (UTC+5) local time to UTC for universal iOS/Android/Google Calendar accuracy
    const startUtc = new Date(
      Date.UTC(year, month - 1, day, detectedTime.hour - 5, detectedTime.minute, 0)
    );
    const endUtc = new Date(startUtc.getTime() + 3 * 60 * 60 * 1000); // 3-hour default gathering
    dtStartLine = `DTSTART:${formatUtcStamp(startUtc)}`;
    dtEndLine = `DTEND:${formatUtcStamp(endUtc)}`;
  } else {
    const startDate = `${year}${pad2(month)}${pad2(day)}`;
    const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
    const endDate = `${nextDay.getUTCFullYear()}${pad2(nextDay.getUTCMonth() + 1)}${pad2(nextDay.getUTCDate())}`;
    dtStartLine = `DTSTART;VALUE=DATE:${startDate}`;
    dtEndLine = `DTEND;VALUE=DATE:${endDate}`;
  }

  const descParts: string[] = [
    `${event.title} — QACHON.UZ orqali tasdiqlangan uchrashuv.`,
  ];
  if (event.location) {
    descParts.push(`Joy va vaqt: ${event.location}`);
  }
  if (event.locationUrl) {
    descParts.push(`Xarita: ${event.locationUrl}`);
  }
  if (freeAttendees.length > 0) {
    descParts.push(
      `Qatnashadiganlar (${freeAttendees.length} kishi): ${freeAttendees
        .map((p) => p.fullName)
        .join(", ")}`
    );
  }

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//QACHON.UZ//Telegram Mini App//UZ",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(event.title)}`,
    ...(event.location ? [`LOCATION:${escapeIcsText(event.location)}`] : []),
    ...(event.locationUrl ? [`URL:${event.locationUrl}`] : []),
    `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(event.title)} boshlanishiga 2 soat qoldi!`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadEventIcs(
  event: EventDocument,
  freeAttendees: ParticipantDocument[]
): void {
  const icsContent = generateEventIcs(event, freeAttendees);
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const slug =
    event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "uchrashuv";

  const link = document.createElement("a");
  link.href = url;
  link.download = `qachon-uz-${slug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
