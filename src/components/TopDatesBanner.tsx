"use client";

import { formatUzbekDate, UZBEK_WEEKDAYS_SHORT } from "@/lib/uzbek";
import type { DaySummary } from "@/types/event";

interface TopDatesBannerProps {
  topDates: DaySummary[];
  totalParticipants: number;
  isOrganizer: boolean;
  onSelectDateToConfirm?: (date: string) => void;
}

export function TopDatesBanner({
  topDates,
  totalParticipants,
  isOrganizer,
  onSelectDateToConfirm,
}: TopDatesBannerProps) {
  if (totalParticipants === 0) {
    return (
      <section
        aria-label="Eng qulay kunlar"
        className="border-b border-slate-200 bg-[#F8FAFC] px-4 py-3"
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Faqat band kunlaringizni bosing — hamma bo‘sh kunlar shu yerda jonli
          ko‘rinadi.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Eng qulay kunlar"
      className="border-b border-slate-200 bg-[#F8FAFC] px-4 py-3"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Eng qulay kunlar
        </span>
        <span className="text-[11px] text-slate-400">Jonli</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {topDates.map((day) => {
          const weekday = UZBEK_WEEKDAYS_SHORT[day.weekdayIndex];
          const isAllFree = day.busyCount === 0;
          const dotColor = isAllFree
            ? "bg-[#10B981]"
            : day.level === "mostly_free"
              ? "bg-amber-500"
              : "bg-[#E11D48]";

          const Tag = isOrganizer && onSelectDateToConfirm ? "button" : "div";

          return (
            <Tag
              key={day.date}
              type={Tag === "button" ? "button" : undefined}
              onClick={
                Tag === "button"
                  ? () => onSelectDateToConfirm?.(day.date)
                  : undefined
              }
              className={`flex min-h-[50px] flex-col justify-center rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left transition ${
                Tag === "button"
                  ? "cursor-pointer hover:border-sky-300 active:scale-[0.98]"
                  : ""
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`}
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-semibold text-slate-900 tabular-nums">
                  {formatUzbekDate(day.date)}
                </span>
              </div>
              <p className="mt-0.5 pl-3.5 text-[11px] font-medium text-slate-500 tabular-nums">
                {weekday} · {day.freeCount}/{totalParticipants}
              </p>
            </Tag>
          );
        })}
      </div>
    </section>
  );
}
