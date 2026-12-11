"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
  Table2,
  WifiOff,
} from "lucide-react";
import { useEventRealtime } from "@/hooks/useEventRealtime";
import { useUiScale } from "@/hooks/useUiScale";
import { computeDaySummaries, getTopBestDates } from "@/lib/schedule";
import { buildShareableSummaryText } from "@/lib/telegram-messages";
import {
  initTelegramWebApp,
  triggerHapticError,
  triggerHapticSelection,
  triggerHapticSuccess,
} from "@/lib/twa";
import { pad2, shiftMonth } from "@/lib/uzbek";
import type { TelegramUserInfo } from "@/types/event";
import { ConfirmDateModal } from "./ConfirmDateModal";
import { ConfirmedTicketCard } from "./ConfirmedTicketCard";
import { EventHeader } from "./EventHeader";
import { MatrixTab } from "./MatrixTab";
import { MyCalendarTab } from "./MyCalendarTab";
import { PlacesTab } from "./PlacesTab";
import { ProxyModal } from "./ProxyModal";
import { TopDatesBanner } from "./TopDatesBanner";

type ActiveTab = "calendar" | "matrix" | "places";

interface ToastState {
  type: "success" | "error";
  text: string;
}

const BOT_USERNAME =
  process.env.NEXT_PUBLIC_BOT_USERNAME || "qachon_uz_bot";

export function EventWorkspace({ eventId }: { eventId: string }) {
  const {
    event,
    participants,
    busyDates,
    venues,
    loading,
    notFound,
    error,
    isOffline,
    retry,
  } = useEventRealtime(eventId);

  const uiScale = useUiScale();

  const [twaReady, setTwaReady] = useState(false);
  const [initData, setInitData] = useState("");
  const [tgUser, setTgUser] = useState<TelegramUserInfo | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("calendar");
  const [activePersonId, setActivePersonId] = useState<string>("");
  const [draftBusyMap, setDraftBusyMap] = useState<
    Record<string, string | null>
  >({});
  const [isDirty, setIsDirty] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [isSavingAllFree, setIsSavingAllFree] = useState(false);
  const [isChangingMonth, setIsChangingMonth] = useState(false);
  const [isSendingNudge, setIsSendingNudge] = useState(false);
  const [isSubmittingVenue, setIsSubmittingVenue] = useState(false);
  const [votingVenueId, setVotingVenueId] = useState<string | null>(null);
  const [proxyModalOpen, setProxyModalOpen] = useState(false);
  const [isAddingProxy, setIsAddingProxy] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmPreselectedDate, setConfirmPreselectedDate] = useState<
    string | null
  >(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Synchronous locks to guarantee zero duplicate writes on rapid double-taps
  const saveLockRef = useRef(false);
  const proxyLockRef = useRef(false);
  const venueLockRef = useRef(false);
  const nudgeLockRef = useRef(false);
  const confirmLockRef = useRef(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, text });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let mounted = true;
    initTelegramWebApp().then((info) => {
      if (!mounted) return;
      setInitData(info.initData);
      if (info.user) {
        setTgUser(info.user);
      }
      setTwaReady(true);
    });
    return () => {
      mounted = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (tgUser && !activePersonId) {
      setActivePersonId(tgUser.id);
    }
  }, [tgUser, activePersonId]);

  const monthPrefix = event ? `${event.year}-${pad2(event.month)}-` : "";

  useEffect(() => {
    if (!event || !activePersonId || isDirty) return;
    const next: Record<string, string | null> = {};
    for (const item of busyDates) {
      if (
        item.participantId === activePersonId &&
        item.date.startsWith(monthPrefix)
      ) {
        next[item.date] = item.reason ?? null;
      }
    }
    setDraftBusyMap(next);
  }, [event, activePersonId, busyDates, monthPrefix, isDirty]);

  const daySummaries = useMemo(() => {
    if (!event) return [];
    return computeDaySummaries(event.year, event.month, participants, busyDates);
  }, [event, participants, busyDates]);

  const topDates = useMemo(
    () => getTopBestDates(daySummaries, 3),
    [daySummaries]
  );

  const topVenue = useMemo(() => {
    if (venues.length === 0) return null;
    return [...venues].sort((a, b) => b.voterIds.length - a.voterIds.length)[0];
  }, [venues]);

  const proxyParticipants = useMemo(
    () => participants.filter((p) => p.isProxy),
    [participants]
  );

  const activeParticipant = useMemo(
    () => participants.find((p) => p.id === activePersonId) ?? null,
    [participants, activePersonId]
  );

  const activePersonName =
    activeParticipant?.fullName || tgUser?.fullName || "Ishtirokchi";
  const activePersonIsProxy = Boolean(
    activeParticipant?.isProxy && activeParticipant.id !== tgUser?.id
  );

  const isOrganizer = Boolean(
    event && tgUser && event.createdBy === tgUser.id
  );
  const isConfirmed = Boolean(
    event && event.status === "confirmed" && event.confirmedDate
  );
  const canMutate = Boolean(initData && tgUser);

  const zoomProps = useMemo(
    () => ({
      percent: uiScale.percent,
      label: uiScale.label,
      canZoomOut: uiScale.canZoomOut,
      canZoomIn: uiScale.canZoomIn,
      onZoomOut: uiScale.zoomOut,
      onZoomIn: uiScale.zoomIn,
    }),
    [
      uiScale.percent,
      uiScale.label,
      uiScale.canZoomOut,
      uiScale.canZoomIn,
      uiScale.zoomOut,
      uiScale.zoomIn,
    ]
  );

  const handleToggleDate = (date: string) => {
    setDraftBusyMap((prev) => {
      const next = { ...prev };
      if (Object.prototype.hasOwnProperty.call(next, date)) {
        delete next[date];
      } else {
        next[date] = null;
      }
      return next;
    });
    setIsDirty(true);
    setJustSaved(false);
  };

  const handleSetReason = (date: string, reason: string | null) => {
    setDraftBusyMap((prev) => ({
      ...prev,
      [date]: reason,
    }));
    setIsDirty(true);
    setJustSaved(false);
  };

  const handleSwitchPerson = (participantId: string) => {
    setActivePersonId(participantId);
    setIsDirty(false);
    setJustSaved(false);
  };

  const persistAvailability = async (
    busyItems: Array<{ date: string; reason: string | null }>,
    mode: "normal" | "all_free"
  ) => {
    if (saveLockRef.current) return;
    if (!event || !tgUser || !initData) {
      triggerHapticError();
      showToast("error", "Saqlash uchun ilovani Telegram orqali oching.");
      return;
    }

    saveLockRef.current = true;
    if (mode === "all_free") {
      setDraftBusyMap({});
      setIsSavingAllFree(true);
    } else {
      setIsSaving(true);
    }

    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/availability`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Init-Data": initData,
          },
          body: JSON.stringify({
            targetParticipantId: activePersonIsProxy
              ? activePersonId
              : undefined,
            targetParticipantName: activePersonIsProxy
              ? activePersonName
              : undefined,
            busyItems,
          }),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        triggerHapticError();
        showToast(
          "error",
          data.error || "Saqlab bo‘lmadi. Qayta urinib ko‘ring."
        );
        return;
      }

      setIsDirty(false);
      setJustSaved(true);
      if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
      savedBadgeTimerRef.current = setTimeout(() => setJustSaved(false), 2600);

      triggerHapticSuccess();
      showToast(
        "success",
        mode === "all_free"
          ? "Hamma kuni bo‘sh deb saqlandi."
          : "Saqlandi va guruhda yangilandi."
      );
    } catch {
      triggerHapticError();
      showToast("error", "Internet aloqasi sust. Qayta urinib ko‘ring.");
    } finally {
      saveLockRef.current = false;
      setIsSaving(false);
      setIsSavingAllFree(false);
    }
  };

  const handleSave = async () => {
    const busyItems = Object.entries(draftBusyMap).map(([date, reason]) => ({
      date,
      reason,
    }));
    await persistAvailability(busyItems, "normal");
  };

  const handleMarkAllFree = async () => {
    await persistAvailability([], "all_free");
  };

  const handleSuggestVenue = async (
    name: string,
    mapUrl: string | null
  ): Promise<boolean> => {
    if (venueLockRef.current) return false;
    if (!event || !initData) {
      triggerHapticError();
      showToast("error", "Joy qo‘shish uchun ilovani Telegram orqali oching.");
      return false;
    }

    venueLockRef.current = true;
    setIsSubmittingVenue(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/venues`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Init-Data": initData,
          },
          body: JSON.stringify({ name, mapUrl }),
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        triggerHapticError();
        showToast("error", data.error || "Joy qo‘shib bo‘lmadi.");
        return false;
      }
      triggerHapticSuccess();
      showToast("success", `"${name}" qo‘shildi.`);
      return true;
    } catch {
      triggerHapticError();
      showToast("error", "Internet aloqasini tekshirib, qayta urining.");
      return false;
    } finally {
      venueLockRef.current = false;
      setIsSubmittingVenue(false);
    }
  };

  const handleToggleVenueVote = async (venueId: string) => {
    if (!event || !initData || votingVenueId) return;

    setVotingVenueId(venueId);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/venues/${encodeURIComponent(venueId)}/vote`,
        {
          method: "POST",
          headers: { "X-Telegram-Init-Data": initData },
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        triggerHapticError();
        showToast("error", data.error || "Ovoz berib bo‘lmadi.");
      }
    } catch {
      triggerHapticError();
      showToast("error", "Aloqa xatoligi. Qayta urining.");
    } finally {
      setVotingVenueId(null);
    }
  };

  const handleSendNudge = async () => {
    if (nudgeLockRef.current || !event || !initData) return;

    nudgeLockRef.current = true;
    setIsSendingNudge(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/nudge`,
        {
          method: "POST",
          headers: { "X-Telegram-Init-Data": initData },
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        triggerHapticError();
        showToast("error", data.error || "Eslatma yuborib bo‘lmadi.");
        return;
      }
      triggerHapticSuccess();
      showToast("success", "Guruhga eslatma yuborildi.");
    } catch {
      triggerHapticError();
      showToast("error", "Internet aloqasini tekshiring.");
    } finally {
      nudgeLockRef.current = false;
      setIsSendingNudge(false);
    }
  };

  const handleCopySummary = async () => {
    if (!event) return;
    const text = buildShareableSummaryText(
      event,
      participants,
      busyDates,
      venues
    );

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      triggerHapticSuccess();
      showToast("success", "Natija nusxalandi.");
    } catch {
      triggerHapticError();
      showToast("error", "Nusxalab bo‘lmadi.");
    }
  };

  const handleAddProxy = async (fullName: string) => {
    if (proxyLockRef.current) return;
    if (!event || !initData) {
      triggerHapticError();
      showToast("error", "Ilovani Telegram orqali oching.");
      return;
    }

    proxyLockRef.current = true;
    setIsAddingProxy(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/proxy`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Init-Data": initData,
          },
          body: JSON.stringify({ fullName, busyItems: [] }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        participant?: { id: string; fullName: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.participant) {
        triggerHapticError();
        showToast("error", data.error || "Qo‘shib bo‘lmadi.");
        return;
      }

      setProxyModalOpen(false);
      setActivePersonId(data.participant.id);
      setDraftBusyMap({});
      setIsDirty(false);
      setJustSaved(false);
      triggerHapticSuccess();
      showToast("success", `${data.participant.fullName} qo‘shildi.`);
    } catch {
      triggerHapticError();
      showToast("error", "Aloqa xatoligi. Qayta urining.");
    } finally {
      proxyLockRef.current = false;
      setIsAddingProxy(false);
    }
  };

  const handleShiftMonth = async (delta: -1 | 1) => {
    if (!event || !isOrganizer || isConfirmed || !initData || isChangingMonth) {
      return;
    }
    const next = shiftMonth(event.year, event.month, delta);
    triggerHapticSelection();

    setIsChangingMonth(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/month`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Init-Data": initData,
          },
          body: JSON.stringify(next),
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        triggerHapticError();
        showToast("error", data.error || "Oyni o‘zgartirib bo‘lmadi.");
        return;
      }
      setIsDirty(false);
      setJustSaved(false);
    } catch {
      triggerHapticError();
      showToast("error", "Oyni o‘zgartirishda xatolik.");
    } finally {
      setIsChangingMonth(false);
    }
  };

  const handleConfirmDate = async (
    date: string,
    location: string | null,
    locationUrl: string | null
  ) => {
    if (confirmLockRef.current || !event || !initData) return;

    confirmLockRef.current = true;
    setIsConfirming(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/confirm`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Init-Data": initData,
          },
          body: JSON.stringify({ confirmedDate: date, location, locationUrl }),
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        triggerHapticError();
        showToast("error", data.error || "Kunni tasdiqlab bo‘lmadi.");
        return;
      }
      setConfirmModalOpen(false);
      triggerHapticSuccess();
      showToast("success", "Sana tasdiqlandi va guruhga yuborildi.");
    } catch {
      triggerHapticError();
      showToast("error", "Internet aloqasi uzildi. Qayta urining.");
    } finally {
      confirmLockRef.current = false;
      setIsConfirming(false);
    }
  };

  if (loading) {
    return <EventSkeleton />;
  }

  if (error && !event) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-[#F8FAFC] text-[#E11D48]">
          <WifiOff className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Ulanishda muammo
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition hover:bg-sky-700 active:scale-[0.99]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          <span>Qayta urinish</span>
        </button>
      </main>
    );
  }

  if (notFound || !event) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-[#F8FAFC] text-slate-500">
          <Calendar className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Uchrashuv topilmadi
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Bu havola yaroqsiz yoki uchrashuv mavjud emas. Yangi jadval ochish
          uchun Telegram guruhingizga @{BOT_USERNAME} ni qo‘shing va{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
            /yangi
          </code>{" "}
          deb yozing.
        </p>
        <a
          href={`https://t.me/${BOT_USERNAME}?startgroup=true`}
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

  const openInTelegramUrl = `https://t.me/${BOT_USERNAME}?start=ev_${encodeURIComponent(event.id)}`;

  return (
    <div className={`min-h-screen bg-white ${isConfirmed ? "pb-10" : "pb-24"}`}>
      <div className="mx-auto max-w-lg">
        {/* Weak/Offline Network Banner */}
        {isOffline ? (
          <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900">
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Internet aloqasi uzilgan. Qayta ulanilmoqda...</span>
            </span>
            <button
              type="button"
              onClick={retry}
              className="shrink-0 font-semibold underline"
            >
              Yangilash
            </button>
          </div>
        ) : null}

        {/* Outside-Telegram Notice */}
        {twaReady && !canMutate ? (
          <div className="flex items-center justify-between gap-3 border-b border-sky-100 bg-sky-50/70 px-4 py-2.5">
            <p className="text-xs font-medium text-slate-700">
              Belgilash uchun Telegram ichida oching.
            </p>
            <a
              href={openInTelegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-[#0284C7] px-2.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <span>Ochish</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
          </div>
        ) : null}

        {isConfirmed ? (
          <ConfirmedTicketCard
            event={event}
            participants={participants}
            busyDates={busyDates}
            daySummaries={daySummaries}
            zoom={zoomProps}
            onCopySummary={handleCopySummary}
            onCalendarDownloaded={() =>
              showToast("success", "Kalendar fayli (.ics) yuklandi.")
            }
          />
        ) : (
          <>
            <EventHeader
              event={event}
              participantCount={participants.length}
              isOrganizer={isOrganizer}
              isChangingMonth={isChangingMonth}
              isSendingNudge={isSendingNudge}
              zoom={zoomProps}
              onShiftMonth={handleShiftMonth}
              onOpenConfirmModal={() => {
                setConfirmPreselectedDate(topDates[0]?.date ?? null);
                setConfirmModalOpen(true);
              }}
              onSendNudge={handleSendNudge}
              onCopySummary={handleCopySummary}
            />

            <TopDatesBanner
              topDates={topDates}
              totalParticipants={participants.length}
              isOrganizer={isOrganizer}
              onSelectDateToConfirm={(date) => {
                setConfirmPreselectedDate(date);
                setConfirmModalOpen(true);
              }}
            />

            {/* iOS-style Segmented Control */}
            <div className="px-4 pt-3.5">
              <div
                role="tablist"
                aria-label="Bo‘limlar"
                className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "calendar"}
                  onClick={() => {
                    triggerHapticSelection();
                    setActiveTab("calendar");
                  }}
                  className={`flex min-h-[38px] min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold transition ${
                    activeTab === "calendar"
                      ? "bg-white text-slate-900 ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Calendar
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="truncate">Mening kunlarim</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "matrix"}
                  onClick={() => {
                    triggerHapticSelection();
                    setActiveTab("matrix");
                  }}
                  className={`flex min-h-[38px] min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold transition ${
                    activeTab === "matrix"
                      ? "bg-white text-slate-900 ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">Umumiy jadval</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "places"}
                  onClick={() => {
                    triggerHapticSelection();
                    setActiveTab("places");
                  }}
                  className={`flex min-h-[38px] min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold transition ${
                    activeTab === "places"
                      ? "bg-white text-slate-900 ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">Joy tanlash</span>
                  {venues.length > 0 ? (
                    <span className="shrink-0 text-[10px] font-semibold text-slate-400 tabular-nums">
                      {venues.length}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <main className="px-3.5 pt-4 sm:px-4">
              {activeTab === "calendar" ? (
                <MyCalendarTab
                  year={event.year}
                  month={event.month}
                  daySummaries={daySummaries}
                  activePersonId={activePersonId}
                  activePersonName={activePersonName}
                  activePersonIsProxy={activePersonIsProxy}
                  selfUserId={tgUser?.id ?? null}
                  selfUserName={tgUser?.firstName ?? null}
                  proxyParticipants={proxyParticipants}
                  draftBusyMap={draftBusyMap}
                  isReadOnly={!canMutate}
                  isSavingAllFree={isSavingAllFree}
                  onToggleDate={handleToggleDate}
                  onSetReason={handleSetReason}
                  onMarkAllFree={handleMarkAllFree}
                  onSwitchPerson={handleSwitchPerson}
                  onOpenProxyModal={() => setProxyModalOpen(true)}
                />
              ) : activeTab === "matrix" ? (
                <MatrixTab
                  daySummaries={daySummaries}
                  participants={participants}
                  busyDates={busyDates}
                  confirmedDate={event.confirmedDate}
                />
              ) : (
                <PlacesTab
                  venues={venues}
                  currentUserId={tgUser?.id ?? null}
                  isReadOnly={!canMutate}
                  isSubmittingVenue={isSubmittingVenue}
                  votingVenueId={votingVenueId}
                  onSuggestVenue={handleSuggestVenue}
                  onToggleVote={handleToggleVenueVote}
                />
              )}
            </main>
          </>
        )}
      </div>

      {/* Sticky Native Bottom Bar */}
      {activeTab === "calendar" && !isConfirmed ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-sm">
          <div className="mx-auto max-w-lg">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isSavingAllFree || !canMutate || isOffline}
              className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-500 ${
                justSaved && !isDirty
                  ? "bg-[#10B981] hover:bg-emerald-600"
                  : "bg-[#0284C7] hover:bg-sky-700"
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  <span>Saqlanmoqda...</span>
                </>
              ) : justSaved && !isDirty ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.25} />
                  <span>Saqlandi</span>
                </>
              ) : (
                <span>Saqlash</span>
              )}
            </button>
          </div>
        </div>
      ) : null}

      <ProxyModal
        open={proxyModalOpen}
        submitting={isAddingProxy}
        onClose={() => setProxyModalOpen(false)}
        onSubmit={handleAddProxy}
      />

      <ConfirmDateModal
        open={confirmModalOpen}
        submitting={isConfirming}
        daySummaries={daySummaries}
        topDates={topDates}
        topVenue={topVenue}
        initialDate={confirmPreselectedDate}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDate}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`animate-toast fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white ${
            toast.type === "success" ? "bg-slate-900" : "bg-[#E11D48]"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={2} />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          )}
          <span>{toast.text}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Exact-geometry shimmer skeleton matching the live header, Top-3 strip,
 * segmented control, shortcut button, and 7x5 calendar grid for zero layout shift.
 */
function EventSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-lg">
        {/* Header skeleton */}
        <div className="border-b border-slate-200 px-4 pb-3.5 pt-3.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="shimmer h-5 w-44 rounded-md" />
            <div className="shimmer h-[30px] w-[96px] rounded-full" />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="shimmer h-3.5 w-28 rounded-md" />
            <div className="shimmer h-9 w-28 rounded-xl" />
          </div>
        </div>

        {/* Top-3 strip skeleton */}
        <div className="border-b border-slate-200 bg-[#F8FAFC] px-4 py-3">
          <div className="shimmer mb-2 h-3 w-24 rounded" />
          <div className="grid grid-cols-3 gap-2">
            <div className="shimmer h-[50px] rounded-xl" />
            <div className="shimmer h-[50px] rounded-xl" />
            <div className="shimmer h-[50px] rounded-xl" />
          </div>
        </div>

        {/* Segmented control skeleton */}
        <div className="px-4 pt-3.5">
          <div className="shimmer h-[46px] rounded-xl" />
        </div>

        {/* Calendar body skeleton */}
        <div className="space-y-4 px-3.5 pt-4 sm:px-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <div className="shimmer h-3 w-24 rounded" />
              <div className="shimmer h-4 w-32 rounded" />
            </div>
            <div className="shimmer h-10 w-36 rounded-xl" />
          </div>

          <div className="shimmer h-[46px] rounded-xl" />

          <div className="grid grid-cols-7 gap-1 pt-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="shimmer h-[46px] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
