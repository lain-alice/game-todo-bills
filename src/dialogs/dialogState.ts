import type { Expense, Game, Schedule, Subscription, Task } from "../lib/types";

/** 지금 열린 입력 창. item이 있으면 수정, 없으면 추가다. */
export type DialogState =
  | { kind: "game"; item?: Game }
  | { kind: "task"; item?: Task; gameId?: string | null }
  | { kind: "schedule"; item?: Schedule; date?: string }
  /** draft: 미리 채울 값. scheduleId: 저장하면 이 일정의 예상 비용을 "지출함"으로 바꾼다. */
  | { kind: "expense"; item?: Expense; draft?: Partial<Expense>; scheduleId?: string }
  | { kind: "subscription"; item?: Subscription }
  | { kind: "budget" };
