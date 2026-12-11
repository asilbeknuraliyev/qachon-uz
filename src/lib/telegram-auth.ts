import crypto from "crypto";
import type { TelegramUserInfo } from "@/types/event";

export interface VerifiedInitDataResult {
  valid: true;
  user: TelegramUserInfo;
  authDate: number;
  queryId: string | null;
}

export interface InvalidInitDataResult {
  valid: false;
  error: string;
}

export type InitDataVerification =
  | VerifiedInitDataResult
  | InvalidInitDataResult;

const MAX_AUTH_AGE_SECONDS = 60 * 60 * 24; // 24 hours

/**
 * Verifies Telegram Mini App `initData` using HMAC-SHA256 per Telegram WebApp specification.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  nowUnixSeconds: number = Math.floor(Date.now() / 1000)
): InitDataVerification {
  if (!initData || !initData.trim()) {
    return { valid: false, error: "Telegram initData topilmadi." };
  }
  if (!botToken || !botToken.trim()) {
    return { valid: false, error: "Serverda TELEGRAM_BOT_TOKEN sozlanmagan." };
  }

  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) {
    return { valid: false, error: "Imzo (hash) noto'g'ri formatda." };
  }

  const entries: Array<[string, string]> = [];
  params.forEach((value, key) => {
    if (key !== "hash") {
      entries.push([key, value]);
    }
  });
  entries.sort(([a], [b]) => a.localeCompare(b));

  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const expectedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHash.toLowerCase(), "hex");

  if (
    receivedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    return { valid: false, error: "Telegram ma'lumotlari tasdiqlanmadi." };
  }

  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number(authDateRaw) : NaN;
  if (!Number.isFinite(authDate)) {
    return { valid: false, error: "auth_date yaroqsiz." };
  }
  if (nowUnixSeconds - authDate > MAX_AUTH_AGE_SECONDS) {
    return {
      valid: false,
      error: "Sessiya muddati tugadi. Ilovani qayta oching.",
    };
  }

  const userRaw = params.get("user");
  if (!userRaw) {
    return { valid: false, error: "Foydalanuvchi ma'lumotlari topilmadi." };
  }

  try {
    const parsed = JSON.parse(userRaw) as {
      id?: number | string;
      first_name?: string;
      last_name?: string;
      username?: string;
    };

    if (!parsed.id || !parsed.first_name) {
      return { valid: false, error: "Foydalanuvchi profili to'liq emas." };
    }

    const firstName = String(parsed.first_name).trim();
    const lastName = parsed.last_name ? String(parsed.last_name).trim() : null;
    const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();

    return {
      valid: true,
      authDate,
      queryId: params.get("query_id"),
      user: {
        id: String(parsed.id),
        firstName,
        lastName,
        fullName: fullName || firstName,
        username: parsed.username ? String(parsed.username).trim() : null,
      },
    };
  } catch {
    return { valid: false, error: "Foydalanuvchi JSON formati buzilgan." };
  }
}
