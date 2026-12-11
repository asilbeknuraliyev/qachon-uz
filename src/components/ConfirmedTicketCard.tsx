"use client";

import { useState } from "react";
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Table2,
} from "lucide-react";
import { downloadEventIcs } from "@/lib/ics";
import { triggerHapticSelection, triggerHapticSuccess } from "@/lib/twa";
import { formatUzbekDateWithWeekday } from "@/lib/uzbek";
import type {
  BusyDateDocument,
  DaySummary,
  EventDocument,
  ParticipantDocument,
} from "@/types/event";
import type { ZoomProps } from "./EventHeader";
import { MatrixTab } from "./MatrixTab";
import { ZoomControl } from "./ZoomControl";

interface ConfirmedTicketCardProps {
  event: EventDocument;
  participants: ParticipantDocument[];
  busyDates: BusyDateDocument[];
  daySummaries: DaySummary[];
  zoom: ZoomProps;
  onCopySummary: () => Promise<void>;
  onCalendarDownloaded: () => void;
}

export function ConfirmedTicketCard({
  event,
  participants,
  busyDates,
  daySummaries,
  zoom,
  onCopySummary,
  onCalendarDownloaded,
}: ConfirmedTicketCardProps) {
  const [showMatrix, setShowMatrix] = useState(false);

  const confirmedDate = event.confirmedDate || "";
  const busyOnDateMap = new Map<string, string | null>();
  for (const item of busyDates) {
    if (item.date === confirmedDate) {
      busyOnDateMap.set(item.participantId, item.reason);
    }
  }

  const freeAttendees = participants.filter((p) => !busyOnDateMap.has(p.id));
  const busyAttendees = participants.filter((p) => busyOnDateMap.has(p.id));

  const handleDownloadIcs = () => {
    triggerHapticSuccess();
    downloadEventIcs(event, freeAttendees);
    onCalendarDownloaded();
  };

  return (
    <div className="animate-tab-enter space-y-4 px-4 pt-4">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Minimal Emerald Top Accent */}
        <div className="h-1.5 w-full bg-[#10B981]" />

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Rasmiy taklifnoma</span>
            </span>
            <ZoomControl {...zoom} />
          </div>

          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            {event.title}
          </h1>

          {/* Date & Location Rows */}
          <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-2.5">
              <Calendar
                className="h-4 w-4 shrink-0 text-[#0284C7]"
                strokeWidth={1.75}
              />
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                {formatUzbekDateWithWeekday(confirmedDate)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <MapPin
                  className="h-4 w-4 shrink-0 text-slate-400"
                  strokeWidth={1.75}
                />
                <span className="truncate text-sm font-medium text-slate-700">
                  {event.location || "Guruhda kelishilgan joy"}
                </span>
              </div>

              {event.locationUrl ? (
                <a
                  href={event.locationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0284C7] hover:bg-slate-50"
                >
                  <span>Xarita</span>
                  <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                </a>
              ) : null}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-4 text-sm font-semibold text-white transition hover:bg-sky-700 active:scale-[0.99]"
            >
              <CalendarPlus className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Kalendarga qo‘shish</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHapticSelection();
                onCopySummary();
              }}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]"
            >
              <Copy className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} />
              <span>Natijani nusxalash</span>
            </button>
          </div>
        </div>

        {/* Dashed Ticket Separator */}
        <div className="border-t border-dashed border-slate-200" />

        {/* Attendees */}
        <div className="space-y-4 p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Qatnasha oladiganlar
              </span>
              <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                {freeAttendees.length}/{participants.length}
              </span>
            </div>

            {freeAttendees.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {freeAttendees.map((person) => (
                  <span
                    key={person.id}
                    className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-900"
                  >
                    {person.fullName}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                Hozircha ro‘yxat bo‘sh.
              </p>
            )}
          </div>

          {busyAttendees.length > 0 ? (
            <div className="border-t border-slate-100 pt-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E11D48] tabular-nums">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Bandlar ({busyAttendees.length})</span>
              </div>
              <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                {busyAttendees.map((person) => {
                  const reason = busyOnDateMap.get(person.id);
                  return (
                    <li
                      key={person.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-800">
                        {person.fullName}
                      </span>
                      <span className="truncate text-slate-500">
                        {reason || "Band"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <button
        type="button"
        onClick={() => {
          triggerHapticSelection();
          setShowMatrix((prev) => !prev);
        }}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
      >
        <Table2 className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
        <span>
          {showMatrix ? "Jadvalni yashirish" : "Umumiy jadvalni ko‘rish"}
        </span>
      </button>

      {showMatrix ? (
        <MatrixTab
          daySummaries={daySummaries}
          participants={participants}
          busyDates={busyDates}
          confirmedDate={event.confirmedDate}
        />
      ) : null}
    </div>
  );
}
