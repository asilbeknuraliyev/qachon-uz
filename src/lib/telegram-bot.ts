import { Bot, InlineKeyboard } from "grammy";
import {
  createEvent,
  getEventById,
  getEventParticipants,
  setEventMessageId,
} from "./firebase/repository";
import {
  buildEventInlineKeyboard,
  buildEventMiniAppUrl,
  getAppBaseUrl,
} from "./telegram-client";
import {
  buildGroupSummaryMessage,
  buildStartPrivateMessage,
  escapeHtml,
} from "./telegram-messages";
import { formatUzbekMonthYear, getTashkentToday } from "./uzbek";

let botInstance: Bot | null = null;
let botInitialized = false;

export function createQachonBot(requestUrl?: string): Bot {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN muhit o‘zgaruvchisi topilmadi.");
  }

  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    const payload = typeof ctx.match === "string" ? ctx.match.trim() : "";
    const appUrl = getAppBaseUrl(requestUrl);
    const botUsername = ctx.me.username;

    if (payload.startsWith("ev_")) {
      const eventId = payload.slice(3).trim();
      if (eventId) {
        try {
          const [event, participants] = await Promise.all([
            getEventById(eventId),
            getEventParticipants(eventId),
          ]);
          if (event) {
            const miniAppUrl = buildEventMiniAppUrl(eventId, appUrl);
            const keyboard = new InlineKeyboard().webApp(
              event.status === "confirmed"
                ? "Taklifnomani ochish"
                : "Kunimni belgilash",
              miniAppUrl
            );
            const monthLabel = formatUzbekMonthYear(event.month, event.year);
            await ctx.reply(
              [
                `<b>${escapeHtml(event.title)}</b>`,
                `${escapeHtml(monthLabel)} · ${participants.length} kishi belgiladi`,
                "",
                "Jadvalni ochish uchun tugmani bosing.",
              ].join("\n"),
              {
                parse_mode: "HTML",
                reply_markup: keyboard,
              }
            );
            return;
          }
        } catch (err) {
          console.error("[QACHON.UZ] /start ev_ lookup error:", err);
        }
        await ctx.reply("Bu uchrashuv topilmadi.");
        return;
      }
    }

    if (ctx.chat?.type === "private") {
      const keyboard = new InlineKeyboard().url(
        "Guruhga qo‘shish",
        `https://t.me/${botUsername}?startgroup=true`
      );
      await ctx.reply(buildStartPrivateMessage(), {
        parse_mode: "HTML",
        reply_markup: keyboard,
        link_preview_options: { is_disabled: true },
      });
      return;
    }

    await ctx.reply(
      "Yangi uchrashuv boshlash uchun <code>/yangi Dekabr gashtagi</code> deb yozing.",
      { parse_mode: "HTML" }
    );
  });

  bot.command("yangi", async (ctx) => {
    const rawTitle = typeof ctx.match === "string" ? ctx.match.trim() : "";
    const title = rawTitle.slice(0, 100) || "Yangi uchrashuv";
    const today = getTashkentToday();
    const from = ctx.from;

    if (!from || !ctx.chat) {
      return;
    }

    const creatorName =
      [from.first_name, from.last_name].filter(Boolean).join(" ").trim() ||
      from.username ||
      "Tashkilotchi";

    try {
      const event = await createEvent({
        chatId: ctx.chat.id,
        title,
        month: today.month,
        year: today.year,
        createdBy: String(from.id),
        createdByName: creatorName,
      });

      const appUrl = getAppBaseUrl(requestUrl);
      const isPrivate = ctx.chat.type === "private";
      const keyboard = buildEventInlineKeyboard(event.id, event.status, {
        appUrl,
        botUsername: ctx.me.username,
        isPrivateChat: isPrivate,
      });

      const messageText = buildGroupSummaryMessage(
        event,
        [],
        [],
        ctx.me.username
      );
      const sent = await ctx.reply(messageText, {
        parse_mode: "HTML",
        reply_markup: keyboard,
        link_preview_options: { is_disabled: true },
      });

      await setEventMessageId(event.id, sent.message_id);
    } catch (error) {
      console.error("[QACHON.UZ] /yangi error:", error);
      await ctx.reply(
        "Uchrashuv yaratishda xatolik yuz berdi. Qayta urinib ko‘ring."
      );
    }
  });

  bot.command(["yordam", "help"], async (ctx) => {
    await ctx.reply(
      [
        "<b>QACHON.UZ buyruqlari</b>",
        "",
        "<code>/yangi [Tadbir nomi]</code> — guruhda yangi jadval yaratish",
        "<code>/start</code> — bot haqida ma’lumot",
      ].join("\n"),
      { parse_mode: "HTML" }
    );
  });

  bot.on("my_chat_member", async (ctx) => {
    const chatType = ctx.chat?.type;
    if (chatType !== "group" && chatType !== "supergroup") return;
    const oldStatus = ctx.myChatMember.old_chat_member.status;
    const newStatus = ctx.myChatMember.new_chat_member.status;
    const wasOut = oldStatus === "left" || oldStatus === "kicked";
    const isNowIn = newStatus === "member" || newStatus === "administrator";
    if (wasOut && isNowIn) {
      try {
        await ctx.reply(
          "Assalomu alaykum! Yig‘ilish kunini oson tanlash uchun <code>/yangi</code> deb yozing.",
          { parse_mode: "HTML" }
        );
      } catch {
        // Ignore if group restricts bot messages initially
      }
    }
  });

  bot.catch((err) => {
    console.error("[QACHON.UZ] grammY error:", err.message);
  });

  return bot;
}

export async function getInitializedBot(requestUrl?: string): Promise<Bot> {
  if (!botInstance) {
    botInstance = createQachonBot(requestUrl);
  }
  if (!botInitialized) {
    await botInstance.init();
    botInitialized = true;
  }
  return botInstance;
}
