import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as api from "../lib/api";
import type { Backup } from "../lib/backup";
import type { Budget, HobbyData, ListKey, Logs, RowOf, TaskLog } from "../lib/types";

type Change = (data: HobbyData) => HobbyData;

/** 목록 하나를 바꾼 새 데이터를 만든다. */
function changeList<K extends ListKey>(data: HobbyData, key: K, change: (rows: RowOf<K>[]) => RowOf<K>[]): HobbyData {
  return { ...data, [key]: change(data[key] as RowOf<K>[]) };
}

function mergeRows<T extends { id: string }>(rows: T[], added: T[]): T[] {
  const ids = new Set(added.map((r) => r.id));
  return [...rows.filter((r) => !ids.has(r.id)), ...added];
}

function mergeLogs(logs: Logs, added: TaskLog[]): Logs {
  const next = { ...logs };
  for (const { task_id, period, count } of added) next[task_id] = { ...next[task_id], [period]: count };
  return next;
}

/**
 * 데이터를 읽고 바꾸는 훅.
 *
 * 바꿀 때는 화면을 먼저 고치고(낙관적 업데이트) 저장은 뒤에서 한다.
 * 저장은 누른 순서대로 하나씩 보낸다. 게임을 만든 뒤에 그 게임의 할 일을 넣어야 하기 때문이다.
 * 저장에 실패하면 알리고, 서버의 데이터로 화면을 되돌린다.
 */
export function useHobbyData(userId: string, onError: (message: string) => void) {
  const [data, setData] = useState<HobbyData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const outOfSync = useRef(false); // 저장에 실패해서 화면이 서버와 다른지
  const version = useRef(0); // 읽는 사이에 바뀐 것이 있는지 알아내는 번호

  const reload = useCallback(async () => {
    const started = version.current;
    try {
      const fresh = await api.fetchAll();
      if (pending.current === 0 && version.current === started) {
        setData(fresh);
        outOfSync.current = false;
      }
      setLoadFailed(false);
    } catch (error) {
      console.error("load", error);
      setLoadFailed(true);
    }
  }, []);

  const commit = useCallback(
    (change: Change, save: () => Promise<void>) => {
      version.current++;
      pending.current++;
      setData((d) => d && change(d));
      queue.current = queue.current.then(async () => {
        try {
          await save();
        } catch (error) {
          console.error("save", error);
          outOfSync.current = true;
          onError("저장하지 못해 되돌렸습니다. 인터넷 연결을 확인하고 다시 시도하세요.");
        }
        pending.current--;
        if (outOfSync.current && pending.current === 0) await reload();
      });
    },
    [onError, reload],
  );

  const actions = useMemo(
    () => ({
      add: <K extends ListKey>(key: K, rows: RowOf<K>[]) =>
        commit((d) => changeList(d, key, (list) => mergeRows(list, rows)), () => api.saveRows(key, rows)),
      update: <K extends ListKey>(key: K, id: string, patch: Partial<RowOf<K>>) =>
        commit(
          (d) => changeList(d, key, (list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r))),
          () => api.updateRow(key, id, patch),
        ),
      remove: (key: ListKey, id: string) =>
        commit((d) => changeList(d, key, (list) => list.filter((r) => r.id !== id)), () => api.deleteRow(key, id)),
      setLogs: (logs: TaskLog[]) =>
        commit((d) => ({ ...d, logs: mergeLogs(d.logs, logs) }), () => api.saveLogs(logs)),
      setBudget: (budget: Budget) => commit((d) => ({ ...d, budget }), () => api.saveBudget(budget, userId)),
      /** 백업을 불러온다. 다른 줄이 가리키는 게임, 할 일부터 차례로 저장한다. */
      restore: ({ logs, budget, ...lists }: Backup) =>
        commit(
          (d) => ({
            games: mergeRows(d.games, lists.games),
            tasks: mergeRows(d.tasks, lists.tasks),
            schedules: mergeRows(d.schedules, lists.schedules),
            expenses: mergeRows(d.expenses, lists.expenses),
            subscriptions: mergeRows(d.subscriptions, lists.subscriptions),
            logs: mergeLogs(d.logs, logs),
            budget,
          }),
          async () => {
            await api.saveRows("games", lists.games);
            await api.saveRows("tasks", lists.tasks);
            await api.saveLogs(logs);
            await api.saveRows("schedules", lists.schedules);
            await api.saveRows("expenses", lists.expenses);
            await api.saveRows("subscriptions", lists.subscriptions);
            await api.saveBudget(budget, userId);
          },
        ),
    }),
    [commit, userId],
  );

  // 처음 열 때와, 다른 기기에서 쓰다가 이 화면으로 돌아왔을 때 읽는다.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 응답을 받은 뒤에 바꾸므로 연달아 그리지 않는다.
    void reload();
    const onVisible = () => {
      if (!document.hidden) void reload();
    };
    // 저장이 끝나기 전에 창을 닫으면 브라우저가 한 번 묻는다.
    const onLeave = (e: BeforeUnloadEvent) => {
      if (pending.current > 0) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisible);
    addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      removeEventListener("beforeunload", onLeave);
    };
  }, [reload]);

  return { data, loadFailed, reload, actions };
}

export type Actions = ReturnType<typeof useHobbyData>["actions"];
