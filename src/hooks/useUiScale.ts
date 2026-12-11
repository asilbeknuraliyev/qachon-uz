"use client";

import { useCallback, useEffect, useState } from "react";

export type UiScaleKey = "sm" | "md" | "lg";

interface ScaleSpec {
  key: UiScaleKey;
  factor: number;
  percent: number;
  label: string;
}

const SCALE_LEVELS: readonly ScaleSpec[] = [
  { key: "sm", factor: 0.9, percent: 90, label: "Kichik" },
  { key: "md", factor: 1.0, percent: 100, label: "O‘rtacha" },
  { key: "lg", factor: 1.16, percent: 116, label: "Katta" },
] as const;

const STORAGE_KEY = "qachon_ui_scale";

function applyRootScale(factor: number): void {
  if (typeof document === "undefined") return;
  document.documentElement.style.fontSize = `${factor * 16}px`;
  document.documentElement.style.setProperty("--ui-scale", String(factor));
}

export function useUiScale() {
  const [index, setIndex] = useState<number>(1); // default 100% ("md")

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const foundIdx = SCALE_LEVELS.findIndex((item) => item.key === saved);
      if (foundIdx !== -1) {
        setIndex(foundIdx);
        applyRootScale(SCALE_LEVELS[foundIdx].factor);
        return;
      }
    } catch {
      // Ignore restricted storage environments
    }
    applyRootScale(SCALE_LEVELS[1].factor);
  }, []);

  const setLevelIndex = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(SCALE_LEVELS.length - 1, nextIdx));
    setIndex(clamped);
    const spec = SCALE_LEVELS[clamped];
    applyRootScale(spec.factor);
    try {
      window.localStorage.setItem(STORAGE_KEY, spec.key);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const zoomOut = useCallback(() => {
    setLevelIndex(index - 1);
  }, [index, setLevelIndex]);

  const zoomIn = useCallback(() => {
    setLevelIndex(index + 1);
  }, [index, setLevelIndex]);

  const current = SCALE_LEVELS[index] ?? SCALE_LEVELS[1];

  return {
    level: current.key,
    percent: current.percent,
    label: current.label,
    canZoomOut: index > 0,
    canZoomIn: index < SCALE_LEVELS.length - 1,
    zoomOut,
    zoomIn,
  };
}
