import { describe, expect, it } from "vitest";
import { buildFromPresets, PRESETS } from "./presets";
import { dailyRate, gameDay, isOpen, periodOf, stampStreak, statusOf, timeLeft } from "./tasks";
import type { Task } from "./types";

const task = (patch: Partial<Task>): Task => ({
  id: "t", game_id: null, title: "숙제", cycle: "daily", goal: 1, month_day: 1, every_days: 42, start_date: null, end_date: null,
  once_per_day: false, link: "", memo: "", active_from: "2026-12-01", sort_order: 0, ...patch,
});

describe("초기화 시각", () => {
  it("새벽 5시 초기화 게임은 4시 59분까지 어제다", () => {
    expect(gameDay(new Date(2026, 11, 25, 4, 59), 5)).toBe("2026-12-24");
    expect(gameDay(new Date(2026, 11, 25, 5, 0), 5)).toBe("2026-12-25");
  });
  it("남은 시간을 알려 준다", () => {
    expect(timeLeft(new Date(2026, 11, 25, 21, 30), "2026-12-26", 5)).toBe("7시간 30분");
    expect(timeLeft(new Date(2026, 11, 25, 5, 0), "2026-12-28", 5)).toBe("3일 0시간");
  });
});

describe("기간", () => {
  it("주간은 정한 요일에 바뀐다", () => {
    const t = task({ cycle: "weekly" });
    expect(periodOf(t, "2026-12-27", 1)).toEqual({ key: "w2026-12-21", next: "2026-12-28" }); // 일요일
    expect(periodOf(t, "2026-12-28", 1).key).toBe("w2026-12-28"); // 월요일
  });
  it("월간은 정한 날짜에 바뀌고 해를 넘긴다", () => {
    const t = task({ cycle: "monthly", month_day: 16 });
    expect(periodOf(t, "2027-01-15")).toEqual({ key: "m2026-12-16", next: "2027-01-16" });
    expect(periodOf(t, "2027-01-16").key).toBe("m2027-01-16");
  });
  it("N일마다는 시작일부터 센다", () => {
    const t = task({ cycle: "every", every_days: 42, start_date: "2026-11-01" });
    expect(periodOf(t, "2026-12-12").key).toBe("c2026-11-01");
    expect(periodOf(t, "2026-12-13")).toEqual({ key: "c2026-12-13", next: "2027-01-24" });
  });
});

describe("완료 여부", () => {
  it("목표 횟수를 채워야 끝난다", () => {
    const t = task({ cycle: "weekly", goal: 3 });
    expect(statusOf(t, { t: { "w2026-12-21": 2 } }, "2026-12-25").done).toBe(false);
    expect(statusOf(t, { t: { "w2026-12-21": 3 } }, "2026-12-25").done).toBe(true);
  });
  it("출석형 이벤트는 출석한 날을 더한다", () => {
    const t = task({ cycle: "event", once_per_day: true, goal: 7 });
    const status = statusOf(t, { t: { "2026-12-24": 1, "2026-12-25": 1 } }, "2026-12-25");
    expect(status).toMatchObject({ total: 2, count: 1, done: true, single: true });
    expect(statusOf(t, { t: { "2026-12-24": 1 } }, "2026-12-25").done).toBe(false);
  });
  it("이벤트는 기간 안에서만 보인다", () => {
    const t = task({ cycle: "event", start_date: "2026-12-20", end_date: "2026-12-25" });
    expect([isOpen(t, "2026-12-19"), isOpen(t, "2026-12-25"), isOpen(t, "2026-12-26")]).toEqual([false, true, false]);
  });
});

describe("도장", () => {
  const tasks = [task({ id: "a" }), task({ id: "b", active_from: "2026-12-24" })];
  const logs = { a: { "2026-12-22": 1, "2026-12-23": 1, "2026-12-24": 1, "2026-12-25": 1 }, b: { "2026-12-24": 1 } };
  it("나중에 추가한 할 일은 그 전날의 도장을 없애지 않는다", () => {
    expect(dailyRate(tasks, logs, "2026-12-23")).toBe(1);
    expect(dailyRate(tasks, logs, "2026-12-25")).toBe(0.5);
  });
  it("오늘을 못 끝냈어도 어제까지의 연속은 이어진다", () => {
    expect(stampStreak(tasks, logs, "2026-12-25")).toBe(3);
    expect(stampStreak([], {}, "2026-12-25")).toBe(0);
  });
});

it("프리셋은 적힌 순서대로 할 일을 만든다", () => {
  const { games, tasks } = buildFromPresets(PRESETS.slice(0, 2));
  expect(games.map((g) => g.name)).toEqual(["원신", "붕괴: 스타레일"]);
  expect(tasks.every((t, i) => i === 0 || t.sort_order > tasks[i - 1].sort_order)).toBe(true);
});
