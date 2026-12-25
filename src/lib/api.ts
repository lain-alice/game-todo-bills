import { addDays, toYmd } from "./dates";
import { supabase } from "./supabase";
import type { Budget, HobbyData, ListKey, Logs, RowOf, TaskLog } from "./types";

// Supabase와 주고받는 코드는 모두 이 파일에 있다.
// user_id는 보내지 않는다. DB가 로그인한 사람으로 채우고, RLS가 한 번 더 확인한다.

const TABLE: Record<ListKey, string> = {
  games: "hobby_games",
  tasks: "hobby_tasks",
  schedules: "hobby_schedules",
  expenses: "hobby_expenses",
  subscriptions: "hobby_subscriptions",
};

const COLUMNS: Record<ListKey, string> = {
  games: "id, name, color, reset_hour, reset_weekday, paused, archived, sort_order",
  tasks:
    "id, game_id, title, cycle, goal, month_day, every_days, start_date, end_date, once_per_day, link, memo, active_from, sort_order",
  schedules: "id, game_id, title, type, start_date, end_date, start_time, yearly, expected_cost, paid, memo",
  expenses: "id, game_id, title, category, amount, original_amount, currency, rate, spent_on, memo, created_at",
  subscriptions: "id, game_id, title, category, amount, every, next_on, bill_day",
};

/** 일일·주간·월간 기록은 최근 것만 읽는다. 도장판과 연속 일수에 충분하다. */
const LOG_DAYS = 120;
/** Supabase가 한 번에 돌려주는 최대 줄 수 */
const PAGE = 1000;

type Page = { data: unknown[] | null; error: Error | null };

/** 1000줄이 넘으면 나눠서 끝까지 읽는다. */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<Page>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

const readList = <K extends ListKey>(key: K) =>
  readAll<RowOf<K>>((from, to) => supabase.from(TABLE[key]).select(COLUMNS[key]).order("id").range(from, to));

const LOG_COLUMNS = "task_id, period, count";

async function readLogs(tasks: HobbyData["tasks"]): Promise<Logs> {
  // 기간이 긴 할 일(이벤트, N일마다)은 오래된 기록도 지금의 완료 여부에 쓰이므로 전부 읽는다.
  const longIds = tasks.filter((t) => t.cycle === "event" || t.cycle === "every").map((t) => t.id);
  const since = addDays(toYmd(new Date()), -LOG_DAYS);
  const query = () => supabase.from("hobby_task_logs").select(LOG_COLUMNS).order("task_id").order("period");
  const chunks = Array.from({ length: Math.ceil(longIds.length / 100) }, (_, i) => longIds.slice(i * 100, i * 100 + 100));
  const parts = await Promise.all([
    readAll<TaskLog>((from, to) => query().gte("updated_at", since).range(from, to)),
    ...chunks.map((ids) => readAll<TaskLog>((from, to) => query().in("task_id", ids).range(from, to))),
  ]);
  const logs: Logs = {};
  for (const { task_id, period, count } of parts.flat()) (logs[task_id] ??= {})[period] = count;
  return logs;
}

async function readBudget(): Promise<Budget> {
  const { data, error } = await supabase.from("hobby_budgets").select("total, by_category").maybeSingle();
  if (error) throw error;
  return (data as Budget | null) ?? { total: 0, by_category: {} };
}

export async function fetchAll(): Promise<HobbyData> {
  const [games, [tasks, logs], schedules, expenses, subscriptions, budget] = await Promise.all([
    readList("games"),
    readList("tasks").then(async (tasks) => [tasks, await readLogs(tasks)] as const),
    readList("schedules"),
    readList("expenses"),
    readList("subscriptions"),
    readBudget(),
  ]);
  return { games, tasks, logs, schedules, expenses, subscriptions, budget };
}

/** 새 줄을 넣는다. 같은 id가 이미 있으면 내용을 바꾼다. */
export async function saveRows<K extends ListKey>(key: K, rows: RowOf<K>[]) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from(TABLE[key]).upsert(rows.slice(i, i + 500));
    if (error) throw error;
  }
}

export async function updateRow<K extends ListKey>(key: K, id: string, patch: Partial<RowOf<K>>) {
  // 테이블 이름이 변수라서 supabase-js가 열 이름을 추론하지 못한다. 타입 검사는 이 함수의 인자에서 한다.
  const { error } = await supabase.from(TABLE[key]).update(patch as Record<string, unknown>).eq("id", id);
  if (error) throw error;
}

export async function deleteRow(key: ListKey, id: string) {
  const { error } = await supabase.from(TABLE[key]).delete().eq("id", id);
  if (error) throw error;
}

export async function saveLogs(logs: TaskLog[]) {
  const updated_at = new Date().toISOString();
  for (let i = 0; i < logs.length; i += 500) {
    const rows = logs.slice(i, i + 500).map((l) => ({ ...l, updated_at }));
    const { error } = await supabase.from("hobby_task_logs").upsert(rows);
    if (error) throw error;
  }
}

export async function saveBudget(budget: Budget, user_id: string) {
  const { error } = await supabase.from("hobby_budgets").upsert({ ...budget, user_id });
  if (error) throw error;
}
