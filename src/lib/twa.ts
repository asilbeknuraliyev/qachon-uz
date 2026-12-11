"use client";

import type { TelegramUserInfo } from "@/types/event";

interface TwaWebAppLike {
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  initData: string;
  initDataUnsafe?: {
    start_param?: string;
    user?: {
      id?: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
  HapticFeedback?: {
    impactOccurred: (
      style: "light" | "medium" | "heavy" | "rigid" | "soft"
    ) => void;
    notificationOccurred: (type: "error" | "success" | "warning") => void;
    selectionChanged: () => void;
  };
}

let cachedWebApp: TwaWebAppLike | null = null;

export async function initTelegramWebApp(): Promise<{
  isTelegram: boolean;
  initData: string;
  startParam: string | null;
  user: TelegramUserInfo | null;
}> {
  if (typeof window === "undefined") {
    return { isTelegram: false, initData: "", startParam: null, user: null };
  }

  try {
    const sdk = await import("@twa-dev/sdk");
    const webApp = sdk.default as unknown as TwaWebAppLike;
    cachedWebApp = webApp;

    webApp.ready();
    webApp.expand();
    try {
      webApp.setHeaderColor?.("#ffffff");
      webApp.setBackgroundColor?.("#f8fafc");
    } catch {
      // Older Telegram clients ignore custom hex colors
    }

    const rawInitData = webApp.initData || "";
    const unsafeUser = webApp.initDataUnsafe?.user;
    const startParam = webApp.initDataUnsafe?.start_param ?? null;

    if (unsafeUser && unsafeUser.id && unsafeUser.first_name) {
      const firstName = String(unsafeUser.first_name).trim();
      const lastName = unsafeUser.last_name
        ? String(unsafeUser.last_name).trim()
        : null;
      return {
        isTelegram: Boolean(rawInitData),
        initData: rawInitData,
        startParam,
        user: {
          id: String(unsafeUser.id),
          firstName,
          lastName,
          fullName: [firstName, lastName].filter(Boolean).join(" ").trim(),
          username: unsafeUser.username ?? null,
        },
      };
    }

    return {
      isTelegram: Boolean(rawInitData),
      initData: rawInitData,
      startParam,
      user: null,
    };
  } catch {
    return { isTelegram: false, initData: "", startParam: null, user: null };
  }
}

export function triggerHapticTap(): void {
  try {
    cachedWebApp?.HapticFeedback?.impactOccurred("light");
  } catch {
    // Ignore outside Telegram
  }
}

export function triggerHapticSelection(): void {
  try {
    cachedWebApp?.HapticFeedback?.selectionChanged();
  } catch {
    // Ignore outside Telegram
  }
}

export function triggerHapticSuccess(): void {
  try {
    cachedWebApp?.HapticFeedback?.notificationOccurred("success");
  } catch {
    // Ignore outside Telegram
  }
}

export function triggerHapticError(): void {
  try {
    cachedWebApp?.HapticFeedback?.notificationOccurred("error");
  } catch {
    // Ignore outside Telegram
  }
}
