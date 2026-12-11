"use client";

import { useState } from "react";
import { Loader2, UserPlus, X } from "lucide-react";

interface ProxyModalProps {
  open: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (fullName: string) => Promise<void>;
}

export function ProxyModal({
  open,
  submitting,
  onClose,
  onSubmit,
}: ProxyModalProps) {
  const [name, setName] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setLocalError("Kamida 2 ta harfdan iborat ism kiriting.");
      return;
    }
    setLocalError(null);
    await onSubmit(cleaned);
    setName("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-3 sm:items-center"
      onClick={submitting ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Boshqa odam qo‘shish
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Yaqiningiz nomidan band kunlarini belgilab bering
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Yopish"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="mt-4">
          <label
            htmlFor="proxy-name-input"
            className="block text-xs font-semibold text-slate-700"
          >
            Ismi
          </label>
          <input
            id="proxy-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (localError) setLocalError(null);
            }}
            maxLength={80}
            placeholder="Masalan: Dilfuza opa"
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            autoFocus
            disabled={submitting}
          />
          {localError ? (
            <p className="mt-1.5 text-xs font-medium text-[#E11D48]">
              {localError}
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] px-4 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>Qo‘shilmoqda...</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" strokeWidth={1.75} />
                <span>Qo‘shish</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
