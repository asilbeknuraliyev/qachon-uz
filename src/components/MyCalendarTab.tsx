"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Plus,
  UserPlus,
  X,
} from "lucide-react";
import { buildCalendarMatrix } from "@/lib/schedule";
import { triggerHapticSelection, triggerHapticTap } from "@/lib/twa";
import {
  formatUzbekDateWithWeekday,
  UZBEK_WEEKDAYS_SHORT,
} from "@/lib/uzbek";
import type { DaySummary, ParticipantDocument } from "@/types/event";

const REASON_PRESETS = [
  "Ishdaman",
  "To‘y bor",
  "Safardaman",
  "Oilaviy ish",
  "O‘qishdaman",
] as const;

const HINT_STORAGE_KEY = "qachon_cal_hint_dismissed";

interface MyCalendarTabProps {
  year: number;
  month: number;
  daySummaries: DaySummary[];
  activePersonId: string;
  activePersonName: string;
  activePersonIsProxy: boolean;
  selfUserId: string | null;
  selfUserName: string | null;
  proxyParticipants: ParticipantDocument[];
  draftBusyMap: Record<string, string | null>;
  isReadOnly: boolean;
  isSavingAllFree: boolean;
  onToggleDate: (date: string) => void;
  onSetReason: (date: string, reason: string | null) => void;
  onMarkAllFree: () => Promise<void>;
  onSwitchPerson: (participantId: string) => void;
  onOpenProxyModal: () => void;
}

export function MyCalendarTab({
  year,
  month,
  daySummaries,
  activePersonId,
  activePersonName,
  activePersonIsProxy,
  selfUserId,
  selfUserName,
  proxyParticipants,
  draftBusyMap,
  isReadOnly,
  isSavingAllFree,
  onToggleDate,
  onSetReason,
  onMarkAllFree,
  onSwitchPerson,
  onOpenProxyModal,
}: MyCalendarTabProps) {
  const [noteEditingDate, setNoteEditingDate] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(HINT_STORAGE_KEY) === "1") {
        setShowHint(false);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const dismissHint = () => {
    setShowHint(false);
    try {
      window.localStorage.setItem(HINT_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  const cells = useMemo(
    () => buildCalendarMatrix(year, month, daySummaries),
    [year, month, daySummaries]
  );

  const otherBusyCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const day of daySummaries) {
      let count = 0;
      for (const entry of day.busyEntries) {
        if (entry.participantId !== activePersonId) count += 1;
      }
      if (count > 0) map.set(day.date, count);
    }
    return map;
  }, [daySummaries, activePersonId]);

  const busyDatesList = useMemo(
    () => Object.keys(draftBusyMap).sort(),
    [draftBusyMap]
  );

  const handleOpenNote = (date: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    triggerHapticSelection();
    setNoteEditingDate(date);
    setNoteInput(draftBusyMap[date] ?? "");
  };

  const handleSaveNote = () => {
    if (!noteEditingDate) return;
    onSetReason(noteEditingDate, noteInput.trim() || null);
    setNoteEditingDate(null);
    triggerHapticTap();
  };

  return (
    <div className="animate-tab-enter space-y-4">
      {/* Person bar + Proxy switcher */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              {activePersonIsProxy ? "Mehmon nomidan" : "Sizning kunlaringiz"}
            </p>
            <p className="truncate text-sm font-semibold text-slate-900">
              {activePersonName}
            </p>
          </div>

          {!isReadOnly ? (
            <button
              type="button"
              onClick={() => {
                triggerHapticSelection();
                onOpenProxyModal();
              }}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
            >
              <UserPlus
                className="h-3.5 w-3.5 shrink-0 text-[#0284C7]"
                strokeWidth={1.75}
              />
              <span>+ Boshqa odam qo‘shish</span>
            </button>
          ) : null}
        </div>

        {proxyParticipants.length > 0 && selfUserId ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerHapticSelection();
                onSwitchPerson(selfUserId);
                setNoteEditingDate(null);
              }}
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition ${
                activePersonId === selfUserId
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100"
              }`}
            >
              {selfUserName || "O‘zim"}
            </button>

            {proxyParticipants.map((proxy) => (
              <button
                key={proxy.id}
                type="button"
                onClick={() => {
                  triggerHapticSelection();
                  onSwitchPerson(proxy.id);
                  setNoteEditingDate(null);
                }}
                className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition ${
                  activePersonId === proxy.id
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100"
                }`}
              >
                {proxy.fullName}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Zero-friction all-free shortcut */}
      {!isReadOnly ? (
        <button
          type="button"
          disabled={isSavingAllFree}
          onClick={onMarkAllFree}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 active:scale-[0.99] disabled:opacity-60"
        >
          {isSavingAllFree ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              <span>Saqlanmoqda...</span>
            </>
          ) : (
            <>
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#10B981]"
                strokeWidth={1.75}
              />
              <span>
                {activePersonIsProxy
                  ? `${activePersonName} — hamma kuni bo‘sh`
                  : "Hamma kuni bo‘shman"}
              </span>
            </>
          )}
        </button>
      ) : null}

      {/* Dismissible single-line inline guidance */}
      {!isReadOnly && showHint ? (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/90 bg-[#F8FAFC] px-3 py-2">
          <p className="text-xs leading-relaxed text-slate-600">
            Band kunlaringizni bosing — qizil bo‘ladi. Keyin pastdagi
            «Saqlash» tugmasini bosing.
          </p>
          <button
            type="button"
            onClick={dismissHint}
            aria-label="Yordamni yopish"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      ) : null}

      {/* Calendar Grid */}
      <div>
        {/* 7-column weekday header */}
        <div className="grid grid-cols-7 gap-1 pb-1.5">
          {UZBEK_WEEKDAYS_SHORT.map((dayName, idx) => (
            <div
              key={dayName}
              className={`py-1 text-center text-[11px] font-semibold uppercase tracking-wide ${
                idx >= 5 ? "text-[#0284C7]" : "text-slate-400"
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* 7-column dates (past dates in Asia/Tashkent are visually dimmed and disabled) */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, index) => {
            if (!cell) {
              return <div key={`empty-${index}`} className="min-h-[46px]" />;
            }

            const isBusy = Object.prototype.hasOwnProperty.call(
              draftBusyMap,
              cell.date
            );
            const reason = isBusy ? draftBusyMap[cell.date] : null;
            const otherBusy = otherBusyCounts.get(cell.date) ?? 0;
            const visibleDots = Math.min(otherBusy, 3);
            const isAllFreeDay =
              !cell.isPast &&
              !isBusy &&
              cell.totalParticipants > 0 &&
              cell.busyCount === 0;
            const isDisabled = isReadOnly || cell.isPast;

            return (
              <div key={cell.date} className="relative min-w-0">
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (isDisabled) return;
                    triggerHapticTap();
                    onToggleDate(cell.date);
                    if (isBusy && noteEditingDate === cell.date) {
                      setNoteEditingDate(null);
                    }
                  }}
                  aria-pressed={isBusy}
                  aria-label={`${formatUzbekDateWithWeekday(cell.date)} — ${
                    cell.isPast
                      ? "O‘tgan kun"
                      : isBusy
                        ? "Bandman"
                        : "Bo‘sh"
                  }`}
                  className={`flex min-h-[46px] w-full flex-col items-center justify-center gap-1 rounded-xl border transition-colors ${
                    cell.isPast
                      ? "cursor-not-allowed border-slate-100 bg-[#F8FAFC] text-slate-400 opacity-45"
                      : isBusy
                        ? "border-[#E11D48] bg-[#E11D48] text-white active:scale-95"
                        : cell.isToday
                          ? "border-[#0284C7] bg-sky-50/50 text-slate-900 ring-2 ring-inset ring-[#0284C7]/60 active:scale-95"
                          : "border-slate-200/80 bg-white text-slate-900 hover:bg-[#F8FAFC] active:scale-95"
                  }`}
                >
                  <span
                    className={`text-[15px] font-semibold leading-none tabular-nums ${
                      cell.isPast
                        ? "text-slate-400"
                        : isBusy
                          ? "text-white"
                          : cell.isWeekend
                            ? "text-[#0284C7]"
                            : "text-slate-900"
                    }`}
                  >
                    {cell.day}
                  </span>

                  {/* Status / other-busy indicator dots */}
                  <span
                    className="flex h-1.5 items-center justify-center gap-0.5"
                    aria-hidden="true"
                  >
                    {isAllFreeDay ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    ) : !cell.isPast ? (
                      <>
                        {Array.from({ length: visibleDots }).map(
                          (_, dotIdx) => (
                            <span
                              key={dotIdx}
                              className={`h-1 w-1 rounded-full ${
                                isBusy ? "bg-white/80" : "bg-rose-400"
                              }`}
                            />
                          )
                        )}
                        {reason ? (
                          <span
                            className={`h-1 w-1 rounded-full ${
                              isBusy ? "bg-sky-200" : "bg-[#0284C7]"
                            }`}
                          />
                        ) : null}
                      </>
                    ) : null}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Clean 3-item color legend directly under the calendar */}
        <div
          aria-label="Ranglar ma’nosi"
          className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-500"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E11D48]" />
            <span>Bandman</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            <span>Hamma bo‘sh</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0284C7] bg-white" />
            <span>Bugun</span>
          </span>
        </div>
      </div>

      {/* Selected busy dates list with inline note action */}
      {busyDatesList.length > 0 ? (
        <div className="border-t border-slate-200 pt-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 tabular-nums">
              Band kunlar ({busyDatesList.length})
            </span>
            <span className="text-[11px] text-slate-400">
              Izoh qo‘shish ixtiyoriy
            </span>
          </div>

          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-[#F8FAFC]">
            {busyDatesList.map((date) => {
              const reason = draftBusyMap[date];
              return (
                <li
                  key={date}
                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 tabular-nums">
                      {formatUzbekDateWithWeekday(date)}
                    </p>
                    {reason ? (
                      <p className="truncate text-xs text-slate-500">
                        {reason}
                      </p>
                    ) : null}
                  </div>
                  {!isReadOnly ? (
                    <button
                      type="button"
                      onClick={(e) => handleOpenNote(date, e)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      {reason ? (
                        <MessageSquare
                          className="h-3.5 w-3.5 text-[#0284C7]"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Plus
                          className="h-3.5 w-3.5 text-slate-400"
                          strokeWidth={1.75}
                        />
                      )}
                      <span>{reason ? "Tahrirlash" : "Izoh"}</span>
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Reason Bottom Sheet */}
      {noteEditingDate ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-3 sm:items-center"
          onClick={() => setNoteEditingDate(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Bandlik sababi
                </p>
                <h4 className="text-base font-semibold text-slate-900 tabular-nums">
                  {formatUzbekDateWithWeekday(noteEditingDate)}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setNoteEditingDate(null)}
                aria-label="Yopish"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    triggerHapticSelection();
                    setNoteInput(preset);
                  }}
                  className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium transition ${
                    noteInput === preset
                      ? "border-[#0284C7] bg-sky-50 text-[#0284C7]"
                      : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              maxLength={120}
              placeholder="Qisqa izoh yozing..."
              className="mt-3 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
              autoFocus
            />

            <div className="mt-3.5 flex gap-2">
              {noteInput ? (
                <button
                  type="button"
                  onClick={() => {
                    onSetReason(noteEditingDate, null);
                    setNoteEditingDate(null);
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  O‘chirish
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleSaveNote}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] px-4 text-sm font-semibold text-white transition hover:bg-sky-700"
              >
                <Check className="h-4 w-4" strokeWidth={2} />
                <span>Tayyor</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
