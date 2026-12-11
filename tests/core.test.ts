import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { extractTimeFromText, generateEventIcs } from "../src/lib/ics";
import { computeDaySummaries, getTopBestDates } from "../src/lib/schedule";
import { verifyTelegramInitData } from "../src/lib/telegram-auth";
import {
  buildConfirmationBroadcastMessage,
  buildGroupSummaryMessage,
  buildNudgeMessage,
  buildShareableSummaryText,
  escapeHtml,
} from "../src/lib/telegram-messages";
import {
  formatUzbekDate,
  formatUzbekDateWithWeekday,
  formatUzbekMonthYear,
  isValidIsoDateForMonth,
} from "../src/lib/uzbek";
import type {
  BusyDateDocument,
  EventDocument,
  ParticipantDocument,
  VenueDocument,
} from "../src/types/event";

function signInitData(
  paramsObj: Record<string, string>,
  botToken: string
): string {
  const entries = Object.entries(paramsObj).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");
  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();
  const hash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const search = new URLSearchParams(paramsObj);
  search.set("hash", hash);
  return search.toString();
}

function makeEvent(overrides: Partial<EventDocument> = {}): EventDocument {
  return {
    id: "ev12345678",
    chatId: -100123,
    messageId: 10,
    title: "Dekabr <gashtak> & choyxona",
    month: 12,
    year: 2026,
    createdBy: "1",
    createdByName: "Alisher",
    status: "active",
    confirmedDate: null,
    location: null,
    locationUrl: null,
    lastNudgeAt: null,
    createdAt: null,
    ...overrides,
  };
}

test("verifyTelegramInitData accepts valid HMAC-SHA256 initData", () => {
  const token = "123456:UNIT_VERIFICATION_TOKEN";
  const now = 1_765_000_000;
  const initData = signInitData(
    {
      auth_date: String(now - 30),
      query_id: "AAEAAQ",
      user: JSON.stringify({
        id: 777123,
        first_name: "Alisher",
        last_name: "Karimov",
        username: "alisher_uz",
      }),
    },
    token
  );

  const result = verifyTelegramInitData(initData, token, now);
  assert.equal(result.valid, true);
  if (result.valid) {
    assert.equal(result.user.id, "777123");
    assert.equal(result.user.fullName, "Alisher Karimov");
    assert.equal(result.user.username, "alisher_uz");
  }
});

test("verifyTelegramInitData rejects tampered hash or expired auth_date", () => {
  const token = "123456:UNIT_VERIFICATION_TOKEN";
  const now = 1_765_000_000;
  const valid = signInitData(
    {
      auth_date: String(now - 10),
      user: JSON.stringify({ id: 42, first_name: "Rustam" }),
    },
    token
  );

  const tampered = valid.replace("Rustam", "Hacker");
  assert.equal(verifyTelegramInitData(tampered, token, now).valid, false);

  const expired = signInitData(
    {
      auth_date: String(now - 60 * 60 * 48),
      user: JSON.stringify({ id: 42, first_name: "Rustam" }),
    },
    token
  );
  assert.equal(verifyTelegramInitData(expired, token, now).valid, false);
});

test("Uzbek date helpers format cleanly", () => {
  assert.equal(formatUzbekMonthYear(12, 2026), "Dekabr 2026");
  assert.equal(formatUzbekDate("2026-12-18"), "18-dekabr");
  assert.equal(
    formatUzbekDateWithWeekday("2026-12-18"),
    "18-dekabr, Juma"
  );
  assert.equal(isValidIsoDateForMonth("2026-02-28", 2026, 2), true);
  assert.equal(isValidIsoDateForMonth("2026-02-29", 2026, 2), false);
});

test("computeDaySummaries and getTopBestDates rank free days highest", () => {
  const participants: ParticipantDocument[] = [
    { id: "1", fullName: "Alisher", username: null, isProxy: false, updatedAt: null },
    { id: "2", fullName: "Rustam", username: null, isProxy: false, updatedAt: null },
    { id: "3", fullName: "Dilfuza opa", username: null, isProxy: true, updatedAt: null },
  ];

  const busyDates: BusyDateDocument[] = [];
  for (let d = 1; d <= 31; d += 1) {
    const iso = `2026-12-${String(d).padStart(2, "0")}`;
    if (d !== 19 && d !== 20) {
      busyDates.push({
        id: `1_${iso}`,
        participantId: "1",
        date: iso,
        reason: "Ishdaman",
      });
    }
    if (d === 21) {
      busyDates.push({
        id: `2_${iso}`,
        participantId: "2",
        date: iso,
        reason: "To‘y bor",
      });
    }
  }

  const summaries = computeDaySummaries(
    2026,
    12,
    participants,
    busyDates,
    "2026-12-10"
  );
  const top = getTopBestDates(summaries, 3);

  assert.equal(top[0].date, "2026-12-19");
  assert.equal(top[0].busyCount, 0);
  assert.equal(top[0].freeCount, 3);
  assert.equal(top[1].date, "2026-12-20");
  assert.equal(top[1].busyCount, 0);

  // Verify Asia/Tashkent past-date and today flags
  const dec9 = summaries.find((s) => s.date === "2026-12-09");
  const dec10 = summaries.find((s) => s.date === "2026-12-10");
  const dec11 = summaries.find((s) => s.date === "2026-12-11");
  assert.equal(dec9?.isPast, true);
  assert.equal(dec9?.isToday, false);
  assert.equal(dec10?.isPast, false);
  assert.equal(dec10?.isToday, true);
  assert.equal(dec11?.isPast, false);
  assert.equal(dec11?.isToday, false);
});

test("Telegram messages escape HTML and format concise Uzbek summaries", () => {
  assert.equal(
    escapeHtml("<script>&\"val\""),
    "&lt;script&gt;&amp;&quot;val&quot;"
  );

  const event = makeEvent();
  const participants: ParticipantDocument[] = [
    { id: "1", fullName: "Alisher", username: null, isProxy: false, updatedAt: null },
    { id: "2", fullName: "Rustam", username: null, isProxy: false, updatedAt: null },
  ];

  const summary = buildGroupSummaryMessage(
    event,
    participants,
    [],
    "qachon_uz_bot"
  );
  assert.match(summary, /Dekabr &lt;gashtak&gt; &amp; choyxona/);
  assert.match(summary, /2 kishi belgiladi/);
  assert.match(summary, /Hamma bo‘sh \(2\/2\)/);
  assert.match(summary, /https:\/\/t\.me\/qachon_uz_bot/);

  const broadcast = buildConfirmationBroadcastMessage(
    event,
    "2026-12-19",
    "Rayhon milliy taomlar, 19:00",
    participants,
    [{ id: "2_2026-12-19", participantId: "2", date: "2026-12-19", reason: "Safardaman" }],
    {
      locationUrl: "https://maps.google.com/?q=Rayhon",
      botUsername: "qachon_uz_bot",
    }
  );
  assert.match(broadcast, /Sana tasdiqlandi/);
  assert.match(broadcast, /19-dekabr, Shanba/);
  assert.match(broadcast, /https:\/\/maps\.google\.com\/\?q=Rayhon/);

  const nudge = buildNudgeMessage(event, 4, "qachon_uz_bot");
  assert.match(nudge, /Hali hamma belgilamadi/);
  assert.match(nudge, /4 kishi/);
});

test("ICS generator produces valid RFC 5545 timed and all-day events", () => {
  assert.deepEqual(extractTimeFromText("Samarqand choyxonasi, 19:30"), {
    hour: 19,
    minute: 30,
  });
  assert.equal(extractTimeFromText("Samarqand choyxonasi"), null);

  const attendees: ParticipantDocument[] = [
    { id: "1", fullName: "Alisher", username: null, isProxy: false, updatedAt: null },
  ];

  const timedIcs = generateEventIcs(
    makeEvent({
      title: "Dekabr gashtagi",
      status: "confirmed",
      confirmedDate: "2026-12-19",
      location: "Rayhon, 19:00",
      locationUrl: "https://maps.google.com/?q=Rayhon",
    }),
    attendees,
    new Date("2026-12-10T10:00:00Z")
  );
  assert.match(timedIcs, /BEGIN:VCALENDAR/);
  assert.match(timedIcs, /DTSTART:20261219T140000Z/);
  assert.match(timedIcs, /DTEND:20261219T170000Z/);
  assert.match(timedIcs, /LOCATION:Rayhon\\, 19:00/);
  assert.match(timedIcs, /BEGIN:VALARM/);

  const allDayIcs = generateEventIcs(
    makeEvent({
      title: "Choyxona",
      status: "confirmed",
      confirmedDate: "2026-12-31",
      location: "Uyda",
    }),
    attendees,
    new Date("2026-12-10T10:00:00Z")
  );
  assert.match(allDayIcs, /DTSTART;VALUE=DATE:20261231/);
  assert.match(allDayIcs, /DTEND;VALUE=DATE:20270101/);
});

test("buildShareableSummaryText includes top venue and details", () => {
  const participants: ParticipantDocument[] = [
    { id: "1", fullName: "Alisher", username: null, isProxy: false, updatedAt: null },
  ];
  const venues: VenueDocument[] = [
    {
      id: "v1",
      name: "Samarqand choyxonasi",
      mapUrl: null,
      suggestedBy: "1",
      suggestedByName: "Alisher",
      voterIds: ["1", "2", "3"],
      createdAt: null,
    },
  ];
  const activeCopy = buildShareableSummaryText(
    makeEvent({ title: "Qishki gashtak" }),
    participants,
    [],
    venues
  );
  assert.match(activeCopy, /Qishki gashtak/);
  assert.match(activeCopy, /Samarqand choyxonasi \(3 ovoz\)/);
});
