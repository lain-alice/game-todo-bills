// DB 테이블의 한 줄을 나타내는 타입. supabase/migrations의 정의와 같아야 한다.
// 날짜는 모두 "2026-12-25" 같은 글자로 다룬다. 글자 순서가 곧 날짜 순서라서 비교가 쉽다.

export type Cycle = "daily" | "weekly" | "monthly" | "every" | "event";
export type Currency = "KRW" | "JPY" | "USD" | "CNY" | "TWD";
export type BillingCycle = "month" | "d30" | "year";

export type Game = {
  id: string;
  name: string;
  color: string;
  reset_hour: number;
  reset_weekday: number;
  paused: boolean;
  archived: boolean;
  sort_order: number;
};

export type Task = {
  id: string;
  game_id: string | null;
  title: string;
  cycle: Cycle;
  goal: number;
  month_day: number;
  every_days: number;
  start_date: string | null;
  end_date: string | null;
  once_per_day: boolean;
  link: string;
  memo: string;
  active_from: string;
  sort_order: number;
};

export type TaskLog = { task_id: string; period: string; count: number };

export type Schedule = {
  id: string;
  game_id: string | null;
  title: string;
  type: string;
  start_date: string;
  end_date: string | null;
  start_time: string | null;
  yearly: boolean;
  expected_cost: number | null;
  paid: boolean;
  memo: string;
};

export type Expense = {
  id: string;
  game_id: string | null;
  title: string;
  category: string;
  amount: number;
  original_amount: number;
  currency: Currency;
  rate: number;
  spent_on: string;
  memo: string;
  created_at: string;
};

export type Subscription = {
  id: string;
  game_id: string | null;
  title: string;
  category: string;
  amount: number;
  every: BillingCycle;
  next_on: string;
  bill_day: number;
};

export type Budget = { total: number; by_category: Record<string, number> };

/** 할 일 id → 기간 → 횟수 */
export type Logs = Record<string, Record<string, number>>;

export type HobbyData = {
  games: Game[];
  tasks: Task[];
  logs: Logs;
  schedules: Schedule[];
  expenses: Expense[];
  subscriptions: Subscription[];
  budget: Budget;
};

/** id가 있는 줄들의 목록으로 다루는 데이터 */
export type Lists = Pick<HobbyData, "games" | "tasks" | "schedules" | "expenses" | "subscriptions">;
export type ListKey = keyof Lists;
export type RowOf<K extends ListKey> = Lists[K][number];
