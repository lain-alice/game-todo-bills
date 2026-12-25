import { CURRENCIES } from "./constants";
import { addDays, addMonths } from "./dates";
import type { Currency, Expense, Subscription } from "./types";

export const formatNumber = (n: number) => n.toLocaleString("ko-KR");
export const formatWon = (n: number) => `${formatNumber(Math.round(n))}원`;

/** 차트에 붙이는 짧은 금액. 13만, 4.5만 */
export function shortWon(n: number): string {
  if (n < 10_000) return formatNumber(Math.round(n));
  return `${formatNumber(n < 100_000 ? Math.round(n / 1000) / 10 : Math.round(n / 10_000))}만`;
}

/** 외화를 원으로 바꾼다. 환율은 통화마다 정한 단위(엔은 100엔) 기준이다. */
export const toWon = (amount: number, currency: Currency, rate: number) =>
  Math.round(currency === "KRW" ? amount : (amount * rate) / CURRENCIES[currency].unit);

export const sumAmount = (expenses: Expense[]) => expenses.reduce((sum, e) => sum + e.amount, 0);

/** 최근에 쓴 순서 */
export const byRecent = (a: Expense, b: Expense) =>
  b.spent_on.localeCompare(a.spent_on) || b.created_at.localeCompare(a.created_at);

/** 정기 결제의 다음 결제일 */
export function nextBilling({ every, next_on, bill_day }: Subscription): string {
  if (every === "d30") return addDays(next_on, 30);
  return addMonths(next_on, every === "year" ? 12 : 1, bill_day);
}
