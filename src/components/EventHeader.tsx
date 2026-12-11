"use client";

import {
  Award,
  Bell,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Users,
} from "lucide-react";
import { formatUzbekMonthYear } from "@/lib/uzbek";
import type { EventDocument } from "@/types/event";
import { ZoomControl } from "./ZoomControl";

const NUDGE_COOLDOWN_MS = 3 * 60 * 60 * 1000;

function getRemainingCooldownLabel(lastNudgeAt: string | null): string | null {
  if (!lastNudgeAt) return null;
  const elapsed = Date.now() - new Date(lastNudgeAt).getTime();
  if (!Number.isFinite(elapsed) || elapsed >= NUDGE_COOLDOWN_MS) return null;
  const remainingMinutes = Math.max(
    1,
    Math.ceil((NUDGE_COOLDOWN_MS - elapsed) / 60000)
  );
  const h = Math.floor(remainingMinutes / 60);
  const m = remainingMinutes % 60;
  if (h > 0 && m > 0) return `${h} s ${m} d`;
  if (h > 0) return `${h} soat`;
  return `${m} daq`;
}

export interface ZoomProps {
  percent: number;
  label: string;
  canZoomOut: boolean;
  canZoomIn: boolean;
  onZoomOut: () => void;
  onZoomIn: () => void;
}

interface EventHeaderProps {
  event: EventDocument;
  participantCount: number;
  isOrganizer: boolean;
  isChangingMonth: boolean;
  isSendingNudge: boolean;
  zoom: ZoomProps;
  onShiftMonth: (delta: -1 | 1) => void;
  onOpenConfirmModal: () => void;
  onSendNudge: () => Promise<void>;
  onCopySummary: () => Promise<void>;
}

export function EventHeader({
  event,
  participantCount,
  isOrganizer,
  isChangingMonth,
  isSendingNudge,
  zoom,
  onShiftMonth,
  onOpenConfirmModal,
  onSendNudge,
  onCopySummary,
}: EventHeaderProps) {
  const monthLabel = formatUzbekMonthYear(event.month, event.year);
  const nudgeCooldown = getRemainingCooldownLabel(event.lastNudgeAt);

  return (
    <header className="border-b border-slate-200 bg-white px-4 pb-3.5 pt-3.5">
      {/* Row 1: Title + discreet compact Zoom control */}
      <div className="flex items-center justify-between gap-2.5">
        <h1 className="min-w-0 truncate text-lg font-bold tracking-tight text-slate-900">
          {event.title}
        </h1>
        <ZoomControl {...zoom} />
      </div>

      {/* Row 2: Respondent count + Month switcher */}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
          <Users
            className="h-3.5 w-3.5 shrink-0 text-slate-400"
            strokeWidth={1.75}
          />
          <span className="truncate">
            {participantCount === 0
              ? "Hali belgilanmagan"
              : `${participantCount} kishi belgiladi`}
          </span>
        </div>

        <div className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-[#F8FAFC]">
          {isOrganizer ? (
            <button
              type="button"
              onClick={() => onShiftMonth(-1)}
              disabled={isChangingMonth}
              aria-label="Oldingi oy"
              className="flex h-9 w-8 items-center justify-center rounded-l-xl text-slate-500 transition hover:text-slate-900 active:bg-slate-200/60 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : null}

          <span className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 tabular-nums">
            {monthLabel}
          </span>

          {isOrganizer ? (
            <button
              type="button"
              onClick={() => onShiftMonth(1)}
              disabled={isChangingMonth}
              aria-label="Keyingi oy"
              className="flex h-9 w-8 items-center justify-center rounded-r-xl text-slate-500 transition hover:text-slate-900 active:bg-slate-200/60 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Organizer controls */}
      {isOrganizer ? (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenConfirmModal}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-50 px-3 text-xs font-semibold text-[#0284C7] ring-1 ring-inset ring-sky-200/80 transition hover:bg-sky-100/70 active:scale-[0.99]"
          >
            <Award className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span className="truncate">Kunni tasdiqlash</span>
          </button>

          <button
            type="button"
            disabled={isSendingNudge || Boolean(nudgeCooldown)}
            onClick={onSendNudge}
            title="Guruhga eslatma yuborish"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-50"
          >
            {isSendingNudge ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <Bell
                className="h-3.5 w-3.5 shrink-0 text-slate-500"
                strokeWidth={1.75}
              />
            )}
            <span>{nudgeCooldown || "Eslatma"}</span>
          </button>

          <button
            type="button"
            onClick={onCopySummary}
            aria-label="Natijani nusxalash"
            title="Natijani nusxalash"
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-[0.97]"
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      ) : null}
    </header>
  );
}
