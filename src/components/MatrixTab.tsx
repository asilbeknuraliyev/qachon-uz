"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Filter,
  MessageSquare,
  Users,
  X,
} from "lucide-react";
import { triggerHapticSelection } from "@/lib/twa";
import {
  formatUzbekDate,
  formatUzbekDateWithWeekday,
  UZBEK_WEEKDAYS_SHORT,
} from "@/lib/uzbek";
import type {
  BusyDateDocument,
  DaySummary,
  ParticipantDocument,
} from "@/types/event";

interface MatrixTabProps {
  daySummaries: DaySummary[];
  participants: ParticipantDocument[];
  busyDates: BusyDateDocument[];
  confirmedDate: string | null;
}

interface SelectedCellDetail {
  date: string;
  participant: ParticipantDocument;
  reason: string | null;
  daySummary: DaySummary;
}

export function MatrixTab({
  daySummaries,
  participants,
  busyDates,
  confirmedDate,
}: MatrixTabProps) {
  const [onlyBestDays, setOnlyBestDays] = useState(false);
  const [selectedCell, setSelectedCell] = useState<SelectedCellDetail | null>(
    null
  );

  const busyLookup = useMemo(() => {
    const map = new Map<string, BusyDateDocument>();
    for (const item of busyDates) {
      map.set(`${item.participantId}_${item.date}`, item);
    }
    return map;
  }, [busyDates]);

  const visibleDays = useMemo(() => {
    if (!onlyBestDays) return daySummaries;
    return daySummaries.filter(
      (day) => day.level === "all_free" || day.level === "mostly_free"
    );
  }, [daySummaries, onlyBestDays]);

  if (participants.length === 0) {
    return (
      <div className="animate-tab-enter rounded-2xl border border-slate-200 bg-[#F8FAFC] px-5 py-10 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400">
          <Users className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <p className="mt-3 text-sm font-medium text-slate-700">
          Hali hech kim belgilamadi. Birinchi bo‘lib boshlang.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-tab-enter space-y-3">
      {/* Filter bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            triggerHapticSelection();
            setOnlyBestDays((prev) => !prev);
          }}
          aria-pressed={onlyBestDays}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
            onlyBestDays
              ? "border-[#10B981] bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Faqat eng qulay kunlar</span>
        </button>

        <span className="text-xs text-slate-500 tabular-nums">
          {visibleDays.length} kun · {participants.length} kishi
        </span>
      </div>

      {/* Spreadsheet Matrix */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="matrix-scroll overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                <th className="sticky left-0 z-20 min-w-[126px] border-r border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Sana
                </th>
                {participants.map((p) => (
                  <th
                    key={p.id}
                    className="min-w-[88px] px-2 py-2.5 text-center"
                  >
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {p.fullName}
                    </p>
                    {p.isProxy ? (
                      <span className="text-[10px] font-medium text-slate-400">
                        Mehmon
                      </span>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {visibleDays.length === 0 ? (
                <tr>
                  <td
                    colSpan={participants.length + 1}
                    className="px-4 py-8 text-center text-xs text-slate-500"
                  >
                    Bu filtr bo‘yicha kun topilmadi.
                  </td>
                </tr>
              ) : (
                visibleDays.map((day) => {
                  const weekday = UZBEK_WEEKDAYS_SHORT[day.weekdayIndex];
                  const isConfirmedRow = confirmedDate === day.date;
                  const ratioColor =
                    day.busyCount === 0
                      ? "bg-emerald-50 text-emerald-700"
                      : day.level === "mostly_free"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-rose-50 text-[#E11D48]";

                  return (
                    <tr
                      key={day.date}
                      className={isConfirmedRow ? "bg-emerald-50/40" : "bg-white"}
                    >
                      <td
                        className={`sticky left-0 z-10 border-r border-slate-200 px-3 py-2 ${
                          isConfirmedRow ? "bg-emerald-50/70" : "bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-900 tabular-nums">
                              {formatUzbekDate(day.date)}
                            </p>
                            <p
                              className={`text-[11px] font-medium ${
                                day.isWeekend ? "text-[#0284C7]" : "text-slate-400"
                              }`}
                            >
                              {weekday}
                            </p>
                          </div>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${ratioColor}`}
                          >
                            {day.freeCount}/{day.totalParticipants}
                          </span>
                        </div>
                      </td>

                      {participants.map((p) => {
                        const busyDoc = busyLookup.get(`${p.id}_${day.date}`);
                        const isBusy = Boolean(busyDoc);

                        return (
                          <td key={p.id} className="p-1 text-center">
                            {isBusy ? (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHapticSelection();
                                  setSelectedCell({
                                    date: day.date,
                                    participant: p,
                                    reason: busyDoc?.reason ?? null,
                                    daySummary: day,
                                  });
                                }}
                                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg bg-rose-50 px-2 text-xs font-semibold text-[#E11D48] transition hover:bg-rose-100/80 active:scale-95"
                              >
                                <span>Band</span>
                                {busyDoc?.reason ? (
                                  <MessageSquare
                                    className="h-3 w-3 shrink-0 opacity-80"
                                    strokeWidth={1.75}
                                  />
                                ) : null}
                              </button>
                            ) : (
                              <div className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg bg-emerald-50/70 px-2 text-xs font-medium text-emerald-700">
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
                                  strokeWidth={1.75}
                                />
                                <span>Bo‘sh</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Busy Cell Popover */}
      {selectedCell ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-3 sm:items-center"
          onClick={() => setSelectedCell(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#E11D48]">Band</p>
                <h4 className="mt-0.5 text-base font-semibold text-slate-900">
                  {selectedCell.participant.fullName}
                </h4>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatUzbekDateWithWeekday(selectedCell.date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                aria-label="Yopish"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Sabab
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {selectedCell.reason || "Sabab yozilmagan"}
              </p>
            </div>

            {selectedCell.daySummary.busyEntries.length > 1 ? (
              <div className="mt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 tabular-nums">
                  Shu kuni bandlar ({selectedCell.daySummary.busyCount})
                </p>
                <ul className="mt-1.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {selectedCell.daySummary.busyEntries.map((entry) => (
                    <li
                      key={entry.participantId}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-800">
                        {entry.fullName}
                      </span>
                      <span className="truncate text-slate-500">
                        {entry.reason || "Band"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setSelectedCell(null)}
              className="mt-4 min-h-[44px] w-full rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Yopish
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
