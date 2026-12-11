"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function EventError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-[#F8FAFC] text-[#E11D48]">
        <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <h1 className="mt-4 text-lg font-bold text-slate-900">
        Jadvalni yuklab bo‘lmadi
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Aloqa sust bo‘lishi mumkin. Qayta urinib ko‘ring.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition hover:bg-sky-700 active:scale-[0.99]"
      >
        <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
        <span>Qayta urinish</span>
      </button>
    </main>
  );
}
