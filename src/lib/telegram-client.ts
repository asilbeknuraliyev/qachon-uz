import { Api, InlineKeyboard } from "grammy";
import type {
  BusyDateDocument,
  EventDocument,
  ParticipantDocument,
} from "@/types/event";
import {
  buildConfirmationBroadcastMessage,
  buildGroupSummaryMessage,
  buildNudgeMessage,
} from "./telegram-messages";

export function getAppBaseUrl(requestUrl?: string): string {
  const fromEnv =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  if (fromEnv) {
    return fromEnv.replace(/\/+$/, "");
  }

  if (requestUrl) {
    try {
      const parsed = new URL(requestUrl);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return "";
    }
  }

  return "";
}

export function buildEventMiniAppUrl(
  eventId: string,
  baseUrl?: string
): string {
  const resolved = (baseUrl || getAppBaseUrl()).replace(/\/+$/, "");
  return `${resolved}/event/${encodeURIComponent(eventId)}`;
}

export function buildEventInlineKeyboard(
  eventId: string,
  status: EventDocument["status"],
  options: {
    appUrl?: string;
    botUsername?: string | null;
    isPrivateChat?: boolean;
  } = {}
): InlineKeyboard {
  const label =
    status === "confirmed" ? "Taklifnomani ochish" : "Kunimni belgilash";

  const webUrl = buildEventMiniAppUrl(eventId, options.appUrl);

  if (options.isPrivateChat) {
    return new InlineKeyboard().webApp(label, webUrl);
  }

  if (options.botUsername) {
    const shortName = process.env.TELEGRAM_MINI_APP_SHORT_NAME?.trim();
    if (shortName) {
      const directMiniApp = `https://t.me/${options.botUsername}/${shortName}?startapp=ev_${encodeURIComponent(eventId)}`;
      return new InlineKeyboard().url(label, directMiniApp);
    }
    if (process.env.TELEGRAM_USE_STARTAPP === "true") {
      const mainMiniApp = `https://t.me/${options.botUsername}?startapp=ev_${encodeURIComponent(eventId)}`;
      return new InlineKeyboard().url(label, mainMiniApp);
    }
    const startLink = `https://t.me/${options.botUsername}?start=ev_${encodeURIComponent(eventId)}`;
    return new InlineKeyboard().url(label, startLink);
  }

  return new InlineKeyboard().url(label, webUrl);
}

let cachedBotUsername: string | null = null;

export async function getTelegramApi(): Promise<{
  api: Api;
  botUsername: string | null;
} | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;

  const api = new Api(token);
  if (!cachedBotUsername) {
    try {
      const me = await api.getMe();
      cachedBotUsername = me.username ?? null;
    } catch {
      cachedBotUsername = null;
    }
  }
  return { api, botUsername: cachedBotUsername };
}

export async function syncGroupSummaryMessage(
  event: EventDocument,
  participants: ParticipantDocument[],
  busyDates: BusyDateDocument[],
  requestUrl?: string
): Promise<{ updated: boolean; reason?: string }> {
  if (!event.chatId || !event.messageId) {
    return { updated: false, reason: "Guruh xabari biriktirilmagan." };
  }

  const client = await getTelegramApi();
  if (!client) {
    return { updated: false, reason: "TELEGRAM_BOT_TOKEN topilmadi." };
  }

  const text = buildGroupSummaryMessage(
    event,
    participants,
    busyDates,
    client.botUsername
  );
  const keyboard = buildEventInlineKeyboard(event.id, event.status, {
    appUrl: getAppBaseUrl(requestUrl),
    botUsername: client.botUsername,
    isPrivateChat: event.chatId > 0,
  });

  try {
    await client.api.editMessageText(event.chatId, event.messageId, text, {
      parse_mode: "HTML",
      reply_markup: keyboard,
      link_preview_options: { is_disabled: true },
    });
    return { updated: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const lower = message.toLowerCase();
    // Ignore benign or unrecoverable Telegram group message states
    if (lower.includes("message is not modified")) {
      return { updated: true };
    }
    if (
      lower.includes("message to edit not found") ||
      lower.includes("message_id_invalid") ||
      lower.includes("chat not found") ||
      lower.includes("bot was kicked") ||
      lower.includes("have no rights")
    ) {
      return { updated: false, reason: "Guruh xabari topilmadi yoki o‘chirilgan." };
    }
    console.error("[QACHON.UZ] editMessageText error:", message);
    return { updated: false, reason: message };
  }
}

export async function sendConfirmationBroadcast(
  event: EventDocument,
  confirmedDate: string,
  location: string | null,
  participants: ParticipantDocument[],
  busyDates: BusyDateDocument[],
  requestUrl?: string,
  locationUrl?: string | null
): Promise<{ sent: boolean; reason?: string }> {
  if (!event.chatId) {
    return { sent: false, reason: "chatId topilmadi." };
  }

  const client = await getTelegramApi();
  if (!client) {
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN topilmadi." };
  }

  const text = buildConfirmationBroadcastMessage(
    event,
    confirmedDate,
    location,
    participants,
    busyDates,
    { locationUrl, botUsername: client.botUsername }
  );
  const keyboard = buildEventInlineKeyboard(event.id, "confirmed", {
    appUrl: getAppBaseUrl(requestUrl),
    botUsername: client.botUsername,
    isPrivateChat: event.chatId > 0,
  });

  try {
    await client.api.sendMessage(event.chatId, text, {
      parse_mode: "HTML",
      reply_markup: keyboard,
      link_preview_options: { is_disabled: true },
    });
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[QACHON.UZ] sendConfirmationBroadcast error:", message);
    return { sent: false, reason: message };
  }
}

export async function sendNudgeReminder(
  event: EventDocument,
  participantCount: number,
  requestUrl?: string
): Promise<{ sent: boolean; reason?: string }> {
  if (!event.chatId) {
    return { sent: false, reason: "chatId topilmadi." };
  }

  const client = await getTelegramApi();
  if (!client) {
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN topilmadi." };
  }

  const text = buildNudgeMessage(event, participantCount, client.botUsername);
  const keyboard = buildEventInlineKeyboard(event.id, "active", {
    appUrl: getAppBaseUrl(requestUrl),
    botUsername: client.botUsername,
    isPrivateChat: event.chatId > 0,
  });

  try {
    await client.api.sendMessage(event.chatId, text, {
      parse_mode: "HTML",
      reply_markup: keyboard,
      link_preview_options: { is_disabled: true },
    });
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[QACHON.UZ] sendNudgeReminder error:", message);
    return { sent: false, reason: message };
  }
}
