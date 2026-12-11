"use client";

import { ZoomIn, ZoomOut } from "lucide-react";
import { triggerHapticTap } from "@/lib/twa";

interface ZoomControlProps {
  percent: number;
  label: string;
  canZoomOut: boolean;
  canZoomIn: boolean;
  onZoomOut: () => void;
  onZoomIn: () => void;
}

/**
 * Compact, fixed-pixel height (~30px) zoom pill so it stays discreet
 * even when root font scaling is set to 116% (Katta).
 */
export function ZoomControl({
  percent,
  label,
  canZoomOut,
  canZoomIn,
  onZoomOut,
  onZoomIn,
}: ZoomControlProps) {
  return (
    <div
      role="group"
      aria-label={`Matn o‘lchami: ${label} (${percent}%)`}
      className="inline-flex h-[30px] shrink-0 items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-0.5"
    >
      <button
        type="button"
        onClick={() => {
          if (!canZoomOut) return;
          triggerHapticTap();
          onZoomOut();
        }}
        disabled={!canZoomOut}
        aria-label="Kichraytirish"
        title="Kichraytirish"
        className="flex h-[26px] w-[28px] items-center justify-center rounded-full text-slate-600 transition hover:bg-white hover:text-slate-900 active:scale-95 disabled:opacity-35"
      >
        <ZoomOut className="h-[13px] w-[13px]" strokeWidth={1.75} />
      </button>

      <span className="min-w-[34px] select-none text-center text-[10px] font-semibold leading-none text-slate-500 tabular-nums">
        {percent}%
      </span>

      <button
        type="button"
        onClick={() => {
          if (!canZoomIn) return;
          triggerHapticTap();
          onZoomIn();
        }}
        disabled={!canZoomIn}
        aria-label="Kattalashtirish"
        title="Kattalashtirish"
        className="flex h-[26px] w-[28px] items-center justify-center rounded-full text-slate-600 transition hover:bg-white hover:text-slate-900 active:scale-95 disabled:opacity-35"
      >
        <ZoomIn className="h-[13px] w-[13px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}
