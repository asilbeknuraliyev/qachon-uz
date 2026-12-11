export type EventStatus = "active" | "confirmed" | "cancelled";

export interface EventDocument {
  id: string;
  chatId: number;
  messageId: number | null;
  title: string;
  month: number; // 1-12
  year: number;
  createdBy: string;
  createdByName: string;
  status: EventStatus;
  confirmedDate: string | null; // YYYY-MM-DD
  location: string | null;
  locationUrl: string | null;
  lastNudgeAt: string | null;
  createdAt: string | null;
}

export interface VenueDocument {
  id: string;
  name: string;
  mapUrl: string | null;
  suggestedBy: string;
  suggestedByName: string;
  voterIds: string[];
  createdAt: string | null;
}

export interface ParticipantDocument {
  id: string; // Telegram User ID or proxy_<id>
  fullName: string;
  username: string | null;
  isProxy: boolean;
  updatedAt: string | null;
}

export interface BusyDateDocument {
  id: string; // `${participantId}_${date}`
  participantId: string;
  date: string; // YYYY-MM-DD
  reason: string | null;
}

export interface BusyEntryDetail {
  participantId: string;
  fullName: string;
  username: string | null;
  isProxy: boolean;
  reason: string | null;
}

export type DayAvailabilityLevel = "all_free" | "mostly_free" | "busy";

export interface DaySummary {
  date: string; // YYYY-MM-DD
  day: number;
  weekdayIndex: number; // 0 = Dushanba ... 6 = Yakshanba
  isWeekend: boolean;
  isToday: boolean;
  isPast: boolean;
  busyEntries: BusyEntryDetail[];
  busyCount: number;
  freeCount: number;
  totalParticipants: number;
  level: DayAvailabilityLevel;
}

export interface TelegramUserInfo {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string | null;
  username: string | null;
}
