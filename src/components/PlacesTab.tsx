"use client";

import { useState } from "react";
import {
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Plus,
  ThumbsUp,
} from "lucide-react";
import { triggerHapticSelection, triggerHapticTap } from "@/lib/twa";
import type { VenueDocument } from "@/types/event";

const QUICK_VENUES = [
  "Samarqand choyxonasi",
  "Rayhon",
  "Uyda",
  "Choyxona",
] as const;

interface PlacesTabProps {
  venues: VenueDocument[];
  currentUserId: string | null;
  isReadOnly: boolean;
  isSubmittingVenue: boolean;
  votingVenueId: string | null;
  onSuggestVenue: (name: string, mapUrl: string | null) => Promise<boolean>;
  onToggleVote: (venueId: string) => Promise<void>;
}

export function PlacesTab({
  venues,
  currentUserId,
  isReadOnly,
  isSubmittingVenue,
  votingVenueId,
  onSuggestVenue,
  onToggleVote,
}: PlacesTabProps) {
  const [name, setName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [showUrlField, setShowUrlField] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const maxVotes = Math.max(1, ...venues.map((v) => v.voterIds.length));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const cleanedUrl = mapUrl.trim();

    if (cleanedName.length < 2) {
      setFormError("Joy nomini kamida 2 ta harf bilan yozing.");
      return;
    }
    if (cleanedUrl && !/^https?:\/\/.+/i.test(cleanedUrl)) {
      setFormError("Havola https:// bilan boshlanishi kerak.");
      return;
    }

    setFormError(null);
    const ok = await onSuggestVenue(cleanedName, cleanedUrl || null);
    if (ok) {
      setName("");
      setMapUrl("");
      setShowUrlField(false);
    }
  };

  return (
    <div className="animate-tab-enter space-y-5">
      {/* Suggest a venue */}
      {!isReadOnly ? (
        <section>
          <h2 className="text-sm font-semibold text-slate-900">
            Qayerda yig‘ilamiz?
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Joy taklif qiling — eng ko‘p ovoz olgani tasdiqlashda avtomatik
            tanlanadi.
          </p>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_VENUES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  triggerHapticSelection();
                  setName(preset);
                  setFormError(null);
                }}
                className="min-h-[34px] rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {preset}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-3 space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError(null);
                }}
                maxLength={100}
                placeholder="Joy nomi va vaqti..."
                disabled={isSubmittingVenue}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSubmittingVenue}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl bg-[#0284C7] px-3.5 text-sm font-semibold text-white transition hover:bg-sky-700 active:scale-[0.98] disabled:opacity-60"
              >
                {isSubmittingVenue ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                )}
                <span>Qo‘shish</span>
              </button>
            </div>

            {!showUrlField ? (
              <button
                type="button"
                onClick={() => {
                  triggerHapticSelection();
                  setShowUrlField(true);
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-medium text-[#0284C7] hover:underline"
              >
                <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Xarita havolasini ulash (ixtiyoriy)</span>
              </button>
            ) : (
              <input
                type="url"
                value={mapUrl}
                onChange={(e) => {
                  setMapUrl(e.target.value);
                  if (formError) setFormError(null);
                }}
                maxLength={500}
                placeholder="https://maps.google.com/... yoki yandex.uz/maps/..."
                disabled={isSubmittingVenue}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />
            )}

            {formError ? (
              <p className="text-xs font-medium text-[#E11D48]">{formError}</p>
            ) : null}
          </form>
        </section>
      ) : null}

      {/* Venues List */}
      <section className="border-t border-slate-200 pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 tabular-nums">
            Takliflar ({venues.length})
          </h3>
        </div>

        {venues.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-8 text-center">
            <MapPin
              className="mx-auto h-5 w-5 text-slate-400"
              strokeWidth={1.75}
            />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Hali joy taklif qilinmagan.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {venues.map((venue, index) => {
              const voteCount = venue.voterIds.length;
              const isLeader = index === 0 && voteCount > 0;
              const hasVoted = Boolean(
                currentUserId && venue.voterIds.includes(currentUserId)
              );
              const isVoting = votingVenueId === venue.id;
              const widthPercent = Math.max(
                6,
                Math.round((voteCount / maxVotes) * 100)
              );

              return (
                <li
                  key={venue.id}
                  className={`rounded-xl border p-3 transition ${
                    isLeader
                      ? "border-emerald-200 bg-emerald-50/35"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {venue.name}
                        </p>
                        {isLeader ? (
                          <span className="shrink-0 rounded-md bg-emerald-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Yetakchi
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                        <span>{venue.suggestedByName}</span>
                        {venue.mapUrl ? (
                          <a
                            href={venue.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#0284C7] hover:underline"
                          >
                            <span>Xarita</span>
                            <ExternalLink
                              className="h-3 w-3"
                              strokeWidth={1.75}
                            />
                          </a>
                        ) : null}
                      </div>

                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            isLeader ? "bg-[#10B981]" : "bg-[#0284C7]/60"
                          }`}
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isReadOnly || isVoting}
                      onClick={() => {
                        triggerHapticTap();
                        onToggleVote(venue.id);
                      }}
                      aria-pressed={hasVoted}
                      aria-label={`${venue.name} uchun ovoz berish`}
                      className={`inline-flex min-h-[44px] min-w-[60px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold tabular-nums transition active:scale-95 disabled:opacity-60 ${
                        hasVoted
                          ? "border-[#0284C7] bg-[#0284C7] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isVoting ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      <span>{voteCount}</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
