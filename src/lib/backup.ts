import { z } from "zod";
import { toYmd } from "./dates";
import type { HobbyData, TaskLog } from "./types";

// 백업 파일을 읽고 쓴다. 파일은 사람이 고쳤을 수도 있으니 zod로 하나하나 검사한다.
// 1) 이 앱이 만든 파일  2) 이전 버전(Claude 아티팩트의 덕질 수첩)이 만든 파일을 모두 받는다.

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const text = (max: number) => z.string().transform((s) => s.slice(0, max));
const title = (max: number) => z.string().min(1).transform((s) => s.slice(0, max));
const int = (min: number, max: number) => z.number().transform((n) => Math.min(max, Math.max(min, Math.round(n))));
const money = int(0, Number.MAX_SAFE_INTEGER);
const color = z.string().regex(/^#[0-9a-f]{6}$/);
const link = z.string().max(500).refine((s) => !s || s.startsWith("https://"));
const cycle = z.enum(["daily", "weekly", "monthly", "every", "event"]);
const currency = z.enum(["KRW", "JPY", "USD", "CNY", "TWD"]);
const every = z.enum(["month", "d30", "year"]);
const period = z.string().regex(/^(all|[wmc]?\d{4}-\d{2}-\d{2})$/);
const gameId = z.uuid().nullable();

const backupSchema = z.object({
  app: z.literal("game-todo-bills"),
  games: z.array(z.object({
    id: z.uuid(), name: title(40), color, reset_hour: int(0, 23), reset_weekday: int(0, 6),
    paused: z.boolean(), archived: z.boolean(), sort_order: z.int(),
  })),
  tasks: z.array(z.object({
    id: z.uuid(), game_id: gameId, title: title(80), cycle, goal: int(1, 999), month_day: int(1, 28),
    every_days: int(1, 365), start_date: ymd.nullable(), end_date: ymd.nullable(), once_per_day: z.boolean(),
    link, memo: text(200), active_from: ymd, sort_order: z.int(),
  })),
  logs: z.array(z.object({ task_id: z.uuid(), period, count: int(0, 999) })),
  schedules: z.array(z.object({
    id: z.uuid(), game_id: gameId, title: title(80), type: z.string(), start_date: ymd, end_date: ymd.nullable(),
    start_time: z.string().nullable(), yearly: z.boolean(), expected_cost: money.nullable(), paid: z.boolean(), memo: text(200),
  })),
  expenses: z.array(z.object({
    id: z.uuid(), game_id: gameId, title: title(80), category: z.string(), amount: money,
    original_amount: z.number().min(0), currency, rate: z.number().positive(), spent_on: ymd, memo: text(200), created_at: z.string(),
  })),
  subscriptions: z.array(z.object({
    id: z.uuid(), game_id: gameId, title: title(80), category: z.string(), amount: money, every, next_on: ymd, bill_day: int(1, 31),
  })),
  budget: z.object({ total: money, by_category: z.record(z.string(), money) }),
});

export type Backup = Omit<HobbyData, "logs"> & { logs: TaskLog[] };

export function toBackupJson({ logs, ...data }: HobbyData): string {
  const rows = Object.entries(logs).flatMap(([task_id, log]) =>
    Object.entries(log).map(([period, count]) => ({ task_id, period, count })),
  );
  return JSON.stringify({ app: "game-todo-bills", ...data, logs: rows });
}

/** 백업 파일의 내용을 읽는다. 형식이 다르면 오류를 던진다. */
export async function parseBackup(json: string): Promise<Backup> {
  const file: unknown = JSON.parse(json);
  if (typeof file === "object" && file && "app" in file && file.app === "deokjil") return fromArtifact(file);
  return backupSchema.parse(file);
}

// ---------- 이전 버전(아티팩트) 파일

const day = ymd.catch(""); // 비었거나 잘못된 날짜는 빈 글자로
const amount = z.coerce.number().min(0).catch(0);
const oldGameId = z.string().catch("");
const order = z.number().catch(0);
const note = text(200).catch("");

const oldDocs = {
  game: z.object({
    name: title(40), color: color.catch("#5a5560"), hour: int(0, 23).catch(5), wd: int(0, 6).catch(1),
    paused: z.boolean().catch(false), gone: z.boolean().catch(false), ord: order,
  }),
  task: z.object({
    title: title(80), gid: oldGameId, cycle, goal: int(1, 999).catch(1), mday: int(1, 28).catch(1), n: int(1, 365).catch(42),
    start: day, end: day, perDay: z.boolean().catch(false), link: link.catch(""), memo: note, from: day, ord: order,
    log: z.record(z.string(), z.number()).catch({}),
  }),
  sched: z.object({
    title: title(80), type: z.string().catch("기타"), gid: oldGameId, date: ymd, end: day,
    time: z.string().regex(/^\d{2}:\d{2}$/).nullable().catch(null), yearly: z.boolean().catch(false),
    cost: amount, paid: z.boolean().catch(false), memo: note,
  }),
  exp: z.object({
    title: title(80), cat: z.string().catch("기타"), gid: oldGameId, amt: amount, orig: z.number().min(0).optional(),
    cur: currency.catch("KRW"), rate: z.number().positive().catch(1), date: ymd, memo: note, ord: order,
  }),
  sub: z.object({
    title: title(80), cat: z.string().catch("기타"), gid: oldGameId, amt: amount, every: every.catch("month"), next: ymd, day: int(1, 31).optional(),
  }),
  set: z.object({ total: amount, cats: z.record(z.string(), amount).catch({}) }),
};

/** 예전 id를 uuid로 바꾼다. 같은 id는 항상 같은 uuid가 되므로 파일을 두 번 불러와도 중복되지 않는다. */
async function toUuid(id: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`deokjil:${id}`)));
  hash[6] = (hash[6] & 0x0f) | 0x80;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = [...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

async function fromArtifact(file: object): Promise<Backup> {
  const { docs } = z.object({ docs: z.array(z.tuple([z.string(), z.looseObject({ kind: z.string() })])) }).parse(file);
  const ids = new Map(await Promise.all(docs.map(async ([id]) => [id, await toUuid(id)] as const)));
  const gameIds = new Set(docs.filter(([, d]) => d.kind === "game").map(([id]) => id));
  const game = (id: string) => (gameIds.has(id) ? ids.get(id)! : null);

  const result: Backup = {
    games: [], tasks: [], logs: [], schedules: [], expenses: [], subscriptions: [], budget: { total: 0, by_category: {} },
  };
  for (const [oldId, doc] of docs) {
    const id = ids.get(oldId)!;
    if (doc.kind === "game") {
      const d = oldDocs.game.parse(doc);
      result.games.push({
        id, name: d.name, color: d.color, reset_hour: d.hour, reset_weekday: d.wd,
        paused: d.paused, archived: d.gone, sort_order: Math.round(d.ord),
      });
    } else if (doc.kind === "task") {
      const d = oldDocs.task.parse(doc);
      result.tasks.push({
        id, game_id: game(d.gid), title: d.title, cycle: d.cycle, goal: d.goal, month_day: d.mday, every_days: d.n,
        start_date: d.start || null, end_date: d.end && d.end >= d.start ? d.end : null, once_per_day: d.perDay,
        link: d.link, memo: d.memo, active_from: d.from || toYmd(new Date()), sort_order: Math.round(d.ord),
      });
      for (const [key, count] of Object.entries(d.log)) {
        if (count > 0 && period.safeParse(key).success) {
          result.logs.push({ task_id: id, period: key, count: Math.min(999, Math.round(count)) });
        }
      }
    } else if (doc.kind === "sched") {
      const d = oldDocs.sched.parse(doc);
      result.schedules.push({
        id, game_id: game(d.gid), title: d.title, type: d.type, start_date: d.date, end_date: d.end > d.date ? d.end : null,
        start_time: d.time, yearly: d.yearly, expected_cost: Math.round(d.cost) || null, paid: d.paid, memo: d.memo,
      });
    } else if (doc.kind === "exp") {
      const d = oldDocs.exp.parse(doc);
      result.expenses.push({
        id, game_id: game(d.gid), title: d.title, category: d.cat, amount: Math.round(d.amt), original_amount: d.orig ?? d.amt,
        currency: d.cur, rate: d.rate, spent_on: d.date, memo: d.memo, created_at: new Date(d.ord || Date.now()).toISOString(),
      });
    } else if (doc.kind === "sub") {
      const d = oldDocs.sub.parse(doc);
      result.subscriptions.push({
        id, game_id: game(d.gid), title: d.title, category: d.cat, amount: Math.round(d.amt), every: d.every,
        next_on: d.next, bill_day: d.day ?? Number(d.next.slice(8)),
      });
    } else if (doc.kind === "set") {
      const d = oldDocs.set.parse(doc);
      const limits = Object.entries(d.cats).filter(([, v]) => v > 0).map(([k, v]) => [k, Math.round(v)]);
      result.budget = { total: Math.round(d.total), by_category: Object.fromEntries(limits) };
    }
  }
  return result;
}
