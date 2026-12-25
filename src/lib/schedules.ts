import { addDays, addMonths, daysBetween } from "./dates";
import { formatWon } from "./money";
import type { HobbyData, Schedule, Subscription, Task } from "./types";

/** 달력에 놓이는 한 칸. 일정, 끝나는 이벤트, 결제일이 모두 이 모양으로 바뀐다. */
export type CalendarItem = {
  key: string;
  title: string;
  label: string;
  game_id: string | null;
  start: string;
  end: string;
} & ({ kind: "schedule"; source: Schedule } | { kind: "task"; source: Task } | { kind: "subscription"; source: Subscription });

/** 일정이 from~to 사이에 놓이는 날짜들. 매년 반복이면 해마다 하나씩 나온다. */
export function occurrences(s: Schedule, from: string, to: string): { start: string; end: string }[] {
  const length = s.end_date ? daysBetween(s.start_date, s.end_date) : 0;
  const overlaps = (start: string) => start <= to && addDays(start, length) >= from;
  if (!s.yearly) return overlaps(s.start_date) ? [{ start: s.start_date, end: addDays(s.start_date, length) }] : [];

  const result = [];
  const first = Number(s.start_date.slice(0, 4));
  for (let year = Math.max(first, Number(from.slice(0, 4)) - 1); year <= Number(to.slice(0, 4)); year++) {
    const start = addMonths(s.start_date, (year - first) * 12);
    if (overlaps(start)) result.push({ start, end: addDays(start, length) });
  }
  return result;
}

export function itemsBetween(
  data: Pick<HobbyData, "schedules" | "subscriptions">,
  /** 아직 끝내지 못한 할 일 */
  openTasks: Task[],
  from: string,
  to: string,
): CalendarItem[] {
  const inRange = (day: string) => day >= from && day <= to;
  const items: CalendarItem[] = data.schedules.flatMap((s) =>
    occurrences(s, from, to).map(({ start, end }) => ({
      kind: "schedule" as const, source: s, key: `${s.id}-${start}`,
      title: s.title, label: s.type, game_id: s.game_id, start, end,
    })),
  );
  for (const t of openTasks) {
    if (t.cycle !== "event" || !t.end_date || !inRange(t.end_date)) continue;
    items.push({
      kind: "task", source: t, key: t.id, title: `${t.title} 종료`, label: "이벤트 마감",
      game_id: t.game_id, start: t.end_date, end: t.end_date,
    });
  }
  for (const s of data.subscriptions) {
    if (!inRange(s.next_on)) continue;
    items.push({
      kind: "subscription", source: s, key: s.id, title: `${s.title} 결제`, label: formatWon(s.amount),
      game_id: s.game_id, start: s.next_on, end: s.next_on,
    });
  }
  const time = (i: CalendarItem) => (i.kind === "schedule" && i.source.start_time) || "";
  return items.sort((a, b) => a.start.localeCompare(b.start) || time(a).localeCompare(time(b)));
}
