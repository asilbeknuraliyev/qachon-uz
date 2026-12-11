export const UZBEK_MONTHS = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
] as const;

export const UZBEK_MONTHS_LOWER = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
] as const;

export const UZBEK_WEEKDAYS_SHORT = [
  "Du",
  "Se",
  "Ch",
  "Pa",
  "Ju",
  "Sh",
  "Ya",
] as const;

export const UZBEK_WEEKDAYS_FULL = [
  "Dushanba",
  "Seshanba",
  "Chorshanba",
  "Payshanba",
  "Juma",
  "Shanba",
  "Yakshanba",
] as const;

/**
 * Returns current date components in Uzbekistan timezone (Asia/Tashkent, UTC+5).
 */
export function getTashkentToday(): {
  year: number;
  month: number;
  day: number;
  iso: string;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const iso = formatter.format(now); // YYYY-MM-DD
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d, iso };
}

export function pad2(num: number): string {
  return String(num).padStart(2, "0");
}

export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoDate(isoDate: string): {
  year: number;
  month: number;
  day: number;
} {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year, month, day };
}

/**
 * Returns 0 for Monday (Du) through 6 for Sunday (Ya).
 */
export function getMondayFirstWeekday(
  year: number,
  month: number,
  day: number
): number {
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7;
}

export function getDaysCountInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getMonthIsoDates(year: number, month: number): string[] {
  const count = getDaysCountInMonth(year, month);
  const dates: string[] = [];
  for (let day = 1; day <= count; day += 1) {
    dates.push(toIsoDate(year, month, day));
  }
  return dates;
}

export function formatUzbekMonth(month: number): string {
  return UZBEK_MONTHS[(month - 1 + 12) % 12] ?? "Yanvar";
}

export function formatUzbekMonthYear(month: number, year: number): string {
  return `${formatUzbekMonth(month)} ${year}`;
}

export function formatUzbekDate(isoDate: string): string {
  const { month, day } = parseIsoDate(isoDate);
  const monthName = UZBEK_MONTHS_LOWER[(month - 1 + 12) % 12] ?? "yanvar";
  return `${day}-${monthName}`;
}

export function formatUzbekDateWithWeekday(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const weekday = UZBEK_WEEKDAYS_FULL[getMondayFirstWeekday(year, month, day)];
  return `${formatUzbekDate(isoDate)}, ${weekday}`;
}

export function formatUzbekDateShortWeekday(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const weekday = UZBEK_WEEKDAYS_SHORT[getMondayFirstWeekday(year, month, day)];
  return `${day}-${UZBEK_MONTHS_LOWER[(month - 1 + 12) % 12]?.slice(0, 3) ?? ""}, ${weekday}`;
}

export function isValidIsoDateForMonth(
  isoDate: string,
  year: number,
  month: number
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const parsed = parseIsoDate(isoDate);
  if (parsed.year !== year || parsed.month !== month) return false;
  const maxDay = getDaysCountInMonth(year, month);
  return parsed.day >= 1 && parsed.day <= maxDay;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
  };
}
