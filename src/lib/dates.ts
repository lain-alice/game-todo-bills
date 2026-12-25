import { WEEKDAYS } from "./constants";

// 날짜는 "2026-12-25" 글자로 주고받고, 계산할 때만 Date로 바꾼다.
// 정오(12시)로 만들면 서머타임이 있는 곳에서도 하루가 밀리지 않는다.

const pad = (n: number) => String(n).padStart(2, "0");

export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(ymd: string, days: number): string {
  const d = parseYmd(ymd);
  d.setDate(d.getDate() + days);
  return toYmd(d);
}

/** from에서 to까지 며칠인지. to가 더 이르면 음수 */
export const daysBetween = (from: string, to: string) =>
  Math.round((parseYmd(to).getTime() - parseYmd(from).getTime()) / 86_400_000);

/** 달을 옮긴다. 그 달에 없는 날(예: 2월 31일)은 말일로 맞춘다. */
export function addMonths(ymd: string, months: number, day = parseYmd(ymd).getDate()): string {
  const d = parseYmd(ymd);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + months + 1, 0).getDate();
  return toYmd(new Date(d.getFullYear(), d.getMonth() + months, Math.min(day, lastDay), 12));
}

export const weekdayOf = (ymd: string) => parseYmd(ymd).getDay();
export const monthOf = (ymd: string) => ymd.slice(0, 7);
export const addToMonth = (month: string, n: number) => monthOf(addMonths(`${month}-01`, n));
export const daysInMonth = (month: string) => daysBetween(`${month}-01`, `${addToMonth(month, 1)}-01`);

/** 12월 25일 (금) */
export function formatDay(ymd: string): string {
  const d = parseYmd(ymd);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

/** 2026년 12월 */
export const formatMonth = (month: string) => `${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월`;

export function dday(today: string, target: string): string {
  const n = daysBetween(today, target);
  return n === 0 ? "오늘" : n > 0 ? `D-${n}` : `D+${-n}`;
}
