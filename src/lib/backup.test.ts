import { expect, it } from "vitest";
import { parseBackup, toBackupJson } from "./backup";
import { buildFromPresets, PRESETS } from "./presets";
import type { HobbyData } from "./types";

it("내보낸 파일을 그대로 다시 읽는다", async () => {
  const { games, tasks } = buildFromPresets(PRESETS.slice(0, 1));
  const data: HobbyData = {
    games, tasks, logs: { [tasks[0].id]: { "2026-12-25": 1 } }, schedules: [], expenses: [], subscriptions: [],
    budget: { total: 150000, by_category: { 과금: 50000 } },
  };
  expect(await parseBackup(toBackupJson(data))).toMatchObject({ ...data, logs: [{ task_id: tasks[0].id, period: "2026-12-25", count: 1 }] });
});

it("이전 버전(아티팩트)의 파일을 옮긴다", async () => {
  const file = JSON.stringify({
    app: "deokjil",
    docs: [
      ["t1", { kind: "task", title: "주간 보스", gid: "g1", cycle: "weekly", goal: 3, mday: 1, from: "2026-12-25", ord: 2.7, log: { "w2026-12-21": 2, "2026-12-01": 0 } }],
      ["g1", { kind: "game", name: "원신", color: "#00a39b", hour: 5, wd: 1, ord: 1.5 }],
      ["e1", { kind: "exp", title: "아크릴", cat: "굿즈", gid: "없는 게임", amt: 16920, orig: 1800, cur: "JPY", rate: 940, date: "2026-12-25", ord: 1798234821016.1 }],
      ["s1", { kind: "sched", title: "생일", type: "생일·기념일", date: "2026-12-31", end: "", time: "", cost: 0, yearly: true }],
      ["p1", { kind: "sub", title: "월정액", cat: "과금", amt: 5900, every: "month", next: "2027-01-31", day: 31 }],
      ["settings", { kind: "set", total: 150000, cats: { 과금: 50000, 굿즈: 0 } }],
    ],
  });
  const backup = await parseBackup(file);
  expect(backup.games[0]).toMatchObject({ name: "원신", reset_hour: 5, archived: false, sort_order: 2 });
  expect(backup.tasks[0]).toMatchObject({ game_id: backup.games[0].id, goal: 3, start_date: null });
  expect(backup.logs).toEqual([{ task_id: backup.tasks[0].id, period: "w2026-12-21", count: 2 }]);
  expect(backup.expenses[0]).toMatchObject({ game_id: null, amount: 16920, original_amount: 1800, currency: "JPY" });
  expect(backup.schedules[0]).toMatchObject({ end_date: null, start_time: null, expected_cost: null, yearly: true });
  expect(backup.subscriptions[0]).toMatchObject({ next_on: "2027-01-31", bill_day: 31 });
  expect(backup.budget).toEqual({ total: 150000, by_category: { 과금: 50000 } });
  expect(await parseBackup(file)).toEqual(backup); // 두 번 불러와도 같은 id
});

it("다른 파일은 거부한다", async () => {
  await expect(parseBackup('{"app":"다른 앱"}')).rejects.toThrow();
  await expect(parseBackup("글자")).rejects.toThrow();
});
