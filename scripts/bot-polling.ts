import fs from "node:fs";
import path from "node:path";

// Load .env.local before importing bot/firebase modules
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

async function main() {
  const { createQachonBot } = await import("../src/lib/telegram-bot");
  const bot = createQachonBot(process.env.APP_URL);

  await bot.api.deleteWebhook({ drop_pending_updates: false });
  await bot.api.setMyCommands([
    { command: "start", description: "Bot haqida va boshlash" },
    { command: "yangi", description: "Yangi uchrashuv jadvalini ochish" },
    { command: "yordam", description: "Foydalanish bo'yicha yordam" },
  ]);

  const me = await bot.api.getMe();
  console.log(`[QACHON.UZ] Bot ishga tushdi: @${me.username} (long polling)`);
  console.log(`[QACHON.UZ] APP_URL: ${process.env.APP_URL || "(sozlanmagan)"}`);

  await bot.start({
    allowed_updates: ["message", "callback_query", "my_chat_member"],
  });
}

main().catch((err) => {
  console.error("[QACHON.UZ] Botni ishga tushirishda xatolik:", err);
  process.exit(1);
});
