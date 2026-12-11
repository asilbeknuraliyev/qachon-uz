"use client";

import { useEffect, useState } from "react";
import { Award, Check, Link2, Loader2, MapPin, X } from "lucide-react";
import {
  formatUzbekDate,
  formatUzbekDateWithWeekday,
  UZBEK_WEEKDAYS_SHORT,
} from "@/lib/uzbek";
import type { DaySummary, VenueDocument } from "@/types/event";

interface ConfirmDateModalProps {
  open: boolean;
  submitting: boolean;
  daySummaries: DaySummary[];
  topDates: DaySummary[];
  topVenue: VenueDocument | null;
  initialDate: string | null;
  onClose: () => void;
  onConfirm: (
    date: string,
    location: string | null,
    locationUrl: string | null
  ) => Promise<void>;
}

export function ConfirmDateModal({
  open,
  submitting,
  daySummaries,
  topDates,
  topVenue,
  initialDate,
  onClose,
  onConfirm,
}: ConfirmDateModalProps) {
  const defaultDate =
    initialDate || topDates[0]?.date || daySummaries[0]?.date || "";
  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [location, setLocation] = useState("");
  const [locationUrl, setLocationUrl] = useState("");

  useEffect(() => {
    if (open) {
      setSelectedDate(
        initialDate || topDates[0]?.date || daySummaries[0]?.date || ""
      );
      if (topVenue) {
        setLocation(topVenue.name);
        setLocationUrl(topVenue.mapUrl || "");
      } else {
        setLocation("");
        setLocationUrl("");
      }
    }
  }, [open, initialDate, topDates, daySummaries, topVenue]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    await onConfirm(
      selectedDate,
      location.trim() || null,
      locationUrl.trim() || null
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-3 sm:items-center"
      onClick={submitting ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Kunni tasdiqlash
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Yakuniy sana guruhga e’lon qilinadi
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Yopish"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {topDates.length > 0 ? (
          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Eng qulay kunlar
            </p>
            <div className="mt-2 space-y-1.5">
              {topDates.map((day) => {
                const isSelected = selectedDate === day.date;
                const weekday = UZBEK_WEEKDAYS_SHORT[day.weekdayIndex];
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDate(day.date)}
                    className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? "border-[#0284C7] bg-sky-50/70"
                        : "border-slate-200 bg-[#F8FAFC] hover:bg-slate-100/70"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">
                        {formatUzbekDate(day.date)} ({weekday})
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {day.totalParticipants === 0
                          ? "Hali belgilanmagan"
                          : day.busyCount === 0
                            ? `Hamma bo‘sh (${day.freeCount}/${day.totalParticipants})`
                            : `${day.freeCount}/${day.totalParticipants} bo‘sh`}
                      </p>
                    </div>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        isSelected
                          ? "border-[#0284C7] bg-[#0284C7] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="mt-4">
          <label
            htmlFor="confirm-date-select"
            className="block text-xs font-semibold text-slate-700"
          >
            Boshqa sana tanlash
          </label>
          <select
            id="confirm-date-select"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-slate-900 focus:border-[#0284C7] focus:bg-white focus:outline-none"
          >
            {daySummaries.map((day) => (
              <option key={day.date} value={day.date}>
                {formatUzbekDateWithWeekday(day.date)}
                {day.totalParticipants > 0
                  ? ` — ${day.freeCount}/${day.totalParticipants} bo‘sh`
                  : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 space-y-2.5">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="confirm-location-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <MapPin className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                <span>Joy va vaqt</span>
              </label>
              {topVenue ? (
                <span className="text-[11px] font-medium text-emerald-700">
                  Yetakchi joy tanlandi
                </span>
              ) : null}
            </div>
            <input
              id="confirm-location-input"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={160}
              placeholder="Rayhon milliy taomlar, 19:00"
              disabled={submitting}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-map-url"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
            >
              <Link2 className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
              <span>Xarita havolasi (ixtiyoriy)</span>
            </label>
            <input
              id="confirm-map-url"
              type="url"
              value={locationUrl}
              onChange={(e) => setLocationUrl(e.target.value)}
              maxLength={500}
              placeholder="https://maps.google.com/..."
              disabled={submitting}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={submitting || !selectedDate}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] px-4 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>Tasdiqlanmoqda...</span>
              </>
            ) : (
              <>
                <Award className="h-4 w-4" strokeWidth={1.75} />
                <span>Tasdiqlash</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
