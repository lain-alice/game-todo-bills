import { addDays, addMonths, daysBetween, parseYmd, toYmd, weekdayOf } from "./dates";
import type { Game, Logs, Task } from "./types";

// 숙제 계산. 모두 순수 함수라서 같은 값을 넣으면 항상 같은 결과가 나온다.
//
// 완료 여부는 따로 저장하지 않는다. "지금 기간의 횟수가 목표에 닿았는지"로 계산하므로
// 초기화 시각이 지나면 기간 이름이 바뀌고, 체크가 저절로 풀린다.

/** 게임이 정해지지 않은 할 일은 하는 게임 중 가장 이른 초기화 시각을 따른다. */
export const baseHour = (games: Game[]) =>
  games.length ? Math.min(...games.map((g) => g.reset_hour)) : 0;

/** 게임 안에서의 오늘. 5시에 초기화되는 게임은 새벽 4시까지 어제다. */
export const gameDay = (now: Date, resetHour: number) =>
  toYmd(new Date(now.getTime() - resetHour * 3_600_000));

/** 이 날이 속한 기간의 이름과 다음 기간이 시작하는 날 */
export function periodOf(task: Task, day: string, resetWeekday = 1): { key: string; next: string | null } {
  switch (task.cycle) {
    case "weekly": {
      const start = addDays(day, -((weekdayOf(day) - resetWeekday + 7) % 7));
      return { key: `w${start}`, next: addDays(start, 7) };
    }
    case "monthly": {
      const thisMonth = day.slice(0, 8) + String(task.month_day).padStart(2, "0");
      const start = thisMonth > day ? addMonths(thisMonth, -1) : thisMonth;
      return { key: `m${start}`, next: addMonths(start, 1) };
    }
    case "every": {
      const anchor = task.start_date ?? task.active_from;
      const start = addDays(anchor, Math.floor(daysBetween(anchor, day) / task.every_days) * task.every_days);
      return { key: `c${start}`, next: addDays(start, task.every_days) };
    }
    case "event":
      if (!task.once_per_day) return { key: "all", next: task.end_date && addDays(task.end_date, 1) };
  }
  return { key: day, next: addDays(day, 1) }; // daily와 출석형 이벤트
}

export type TaskStatus = {
  key: string;
  next: string | null;
  /** 이번 기간의 횟수 */
  count: number;
  /** 출석형 이벤트에서 지금까지 출석한 날. 나머지는 count와 같다. */
  total: number;
  done: boolean;
  /** 한 번 누르면 끝나는 할 일인지. 아니면 −/+ 버튼을 보여 준다. */
  single: boolean;
};

export function statusOf(task: Task, logs: Logs, day: string, resetWeekday?: number): TaskStatus {
  const { key, next } = periodOf(task, day, resetWeekday);
  const log = logs[task.id] ?? {};
  const count = log[key] ?? 0;
  if (task.cycle === "event" && task.once_per_day) {
    const total = Object.values(log).reduce((a, b) => a + b, 0);
    return { key, next, count, total, done: count > 0 || total >= task.goal, single: true };
  }
  return { key, next, count, total: count, done: count >= task.goal, single: task.goal === 1 };
}

/** 기간 이벤트는 시작일과 종료일 사이에만 보인다. */
export const isOpen = (task: Task, day: string) =>
  task.cycle !== "event" ||
  ((!task.start_date || task.start_date <= day) && (!task.end_date || task.end_date >= day));

/** 그날 일일 숙제를 얼마나 했는지. 0에서 1 사이 */
export function dailyRate(tasks: Task[], logs: Logs, day: string): number {
  let total = 0;
  let done = 0;
  for (const task of tasks) {
    const count = logs[task.id]?.[day];
    if (task.cycle !== "daily" || (task.active_from > day && !count)) continue;
    total++;
    if ((count ?? 0) >= task.goal) done++;
  }
  return total ? done / total : 0;
}

/** 도장이 며칠 이어졌는지. 오늘 것을 아직 못 끝냈으면 어제부터 센다. */
export function stampStreak(tasks: Task[], logs: Logs, today: string): number {
  let day = dailyRate(tasks, logs, today) >= 1 ? today : addDays(today, -1);
  let streak = 0;
  while (dailyRate(tasks, logs, day) >= 1) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/** 다음 초기화까지 남은 시간 */
export function timeLeft(now: Date, next: string, resetHour: number): string {
  const at = parseYmd(next);
  at.setHours(resetHour, 0, 0, 0);
  const min = Math.max(0, Math.ceil((at.getTime() - now.getTime()) / 60_000));
  if (min >= 1440) return `${Math.floor(min / 1440)}일 ${Math.floor((min % 1440) / 60)}시간`;
  return min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`;
}
