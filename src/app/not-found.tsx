import { Calendar, Send } from "lucide-react";

const BOT_USERNAME =
  process.env.NEXT_PUBLIC_BOT_USERNAME || "qachon_uz_bot";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-[#F8FAFC] text-slate-500">
        <Calendar className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <h1 className="mt-4 text-lg font-bold text-slate-900">
        Sahifa topilmadi
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Yangi uchrashuv jadvalini ochish uchun Telegram guruhingizga @
        {BOT_USERNAME} ni qo‘shing va{" "}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
          /yangi
        </code>{" "}
        deb yozing.
      </p>
      <a
        href={`https://t.me/${BOT_USERNAME}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition hover:bg-sky-700"
      >
        <Send className="h-4 w-4" strokeWidth={1.75} />
        <span>@{BOT_USERNAME} ni ochish</span>
      </a>
    </main>
  );
}
