"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Send,
  Users,
} from "lucide-react";
import { initTelegramWebApp } from "@/lib/twa";

const BOT_USERNAME =
  process.env.NEXT_PUBLIC_BOT_USERNAME || "qachon_uz_bot";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryParam =
      params.get("tgWebAppStartParam") || params.get("startapp");
    if (queryParam && queryParam.startsWith("ev_")) {
      const eventId = queryParam.slice(3).trim();
      if (eventId) {
        router.replace(`/event/${encodeURIComponent(eventId)}`);
        return;
      }
    }

    initTelegramWebApp().then((info) => {
      if (info.startParam && info.startParam.startsWith("ev_")) {
        const eventId = info.startParam.slice(3).trim();
        if (eventId) {
          router.replace(`/event/${encodeURIComponent(eventId)}`);
        }
      }
    });
  }, [router]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-between bg-white px-5 py-10">
      <div>
        <div className="inline-flex items-center gap-2 text-sky-600">
          <Calendar className="h-5 w-5" strokeWidth={1.75} />
          <span className="text-sm font-bold tracking-tight">QACHON.UZ</span>
        </div>

        <h1 className="mt-6 text-2xl font-bold leading-snug tracking-tight text-slate-900">
          Guruh uchrashuvi kunini ortiqcha bahssiz kelishib oling
        </h1>

        <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
          Har bir ishtirokchi faqat band kunlarini belgilaydi. Tizim hamma
          bo‘sh bo‘lgan eng qulay sanalarni avtomatik hisoblab, Telegram
          guruhida ko‘rsatadi.
        </p>

        <ol className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
          {[
            {
              icon: Users,
              title: "Botni guruhga qo‘shing",
              desc: "Oilaviy, do‘stlar yoki hamkasblar Telegram guruhiga ulang.",
            },
            {
              icon: Calendar,
              title: "/yangi buyrug‘ini yuboring",
              desc: "Guruhda /yangi Dekabr gashtagi deb yozing — jonli karta chiqadi.",
            },
            {
              icon: CheckCircle2,
              title: "Eng qulay kunni tasdiqlang",
              desc: "Ishtirokchilar band kunlarini belgilagach, yakuniy sanani e’lon qiling.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="flex items-start gap-3.5 py-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-sky-600 ring-1 ring-slate-200">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {step.desc}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 space-y-2.5">
          <a
            href={`https://t.me/${BOT_USERNAME}?startgroup=true`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-4 text-sm font-semibold text-white transition hover:bg-sky-700 active:scale-[0.99]"
          >
            <Send className="h-4 w-4" strokeWidth={1.75} />
            <span>Guruhga qo‘shish</span>
          </a>

          <a
            href={`https://t.me/${BOT_USERNAME}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]"
          >
            <span>@{BOT_USERNAME} ni ochish</span>
            <ArrowUpRight className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
          </a>
        </div>
      </div>

      <footer className="pt-8 text-center text-xs text-slate-400">
        QACHON.UZ · Telegram Mini App
      </footer>
    </main>
  );
}
