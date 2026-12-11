# QACHON.UZ — Telegram Bot & Mini App

**QACHON.UZ** — Telegram guruhlarida gashtak, choyxona, oilaviy yig‘ilish va do‘stlar uchrashuvini ortiqcha ovozli xabarlarsiz tez kelishish uchun yaratilgan **Telegram Bot + Telegram Mini App**.

Ishtirokchilar faqat **band kunlarini** belgilaydi — tizim hamma bo‘sh bo‘lgan eng qulay kunlarni **Firebase Cloud Firestore (`onSnapshot`)** orqali jonli hisoblab, guruh xabarini avtomatik yangilab boradi.

## Imkoniyatlar
- **Hamma kuni bo‘shman** — band kuni yo‘qlar uchun 1 bosishda tezkor saqlash
- **Joy tanlash** — choyxona yoki uchrashuv joyini taklif qilish, xarita havolasi va jonli ovoz berish
- **Eslatma yuborish** — tashkilotchi uchun 3 soatlik limitli guruh eslatmasi
- **Rasmiy taklifnoma va `.ics` eksport** — sana tasdiqlangach telefon kalendariga saqlash
- **Natijani nusxalash** — 1 bosishda natijani boshqa chatlarga ulashish

## Texnologiyalar
- **Next.js 15 (App Router)** + TypeScript + Tailwind CSS + Lucide React
- **Firebase Cloud Firestore** (`qachon-uz-90624`, `europe-west3`)
- **grammY** — `/api/telegram/webhook` va `/api/telegram/setup`
- **@twa-dev/sdk** + server tomonida `initData` **HMAC-SHA256** tekshiruvi

## Ishga tushirish
```bash
npm ci
npm run build
npm run start
```

## Render.com ga deploy qilish
1. Repozitoriyni **Render** ga ulang (`render.yaml` avtomatik o‘qiladi).
2. Environment variables bo‘limida quyidagilarni kiriting:
   - `TELEGRAM_BOT_TOKEN` — Telegram bot tokeningiz
   - `APP_URL` — Render bergan HTTPS manzil
   - `NEXT_PUBLIC_APP_URL` — xuddi shu HTTPS manzil
3. Deploy tugagach, webhookni ulash uchun bir marta oching:
   ```
   https://<domen>/api/telegram/setup?secret=<WEBHOOK_SETUP_SECRET>
   ```

## Bot buyruqlari
- `/start` — Qisqacha ma’lumot va **Guruhga qo‘shish** tugmasi
- `/yangi [Tadbir nomi]` — Guruhda yangi tadbir jadvalini ochish
- `/yordam` — Buyruqlar ro‘yxati
