import { useState } from "react";
import { useApp } from "../AppContext";
import { Dialog } from "../components/Dialog";
import { Check, Field, GameSelect, Select, numberOf, textOf } from "../components/fields";
import { CYCLE_LABEL, CYCLE_ORDER } from "../lib/constants";
import { gameDay } from "../lib/tasks";
import type { Cycle, Task } from "../lib/types";

export function TaskDialog({ item, gameId, onClose }: { item?: Task; gameId?: string | null; onClose: () => void }) {
  const { data, actions, now, today, baseHour, gameOf, notify } = useApp();
  const [cycle, setCycle] = useState<Cycle>(item?.cycle ?? "daily");
  const [start, setStart] = useState(item?.start_date ?? today);

  function save(form: FormData) {
    const title = textOf(form, "title");
    if (!title) return;
    const game_id = textOf(form, "game_id") || null;
    const values = {
      title, game_id, cycle,
      goal: numberOf(form, "goal", 1),
      link: textOf(form, "link"),
      memo: textOf(form, "memo"),
      // 지금 주기에서 쓰지 않는 칸은 화면에 없으므로 원래 값이나 기본값을 지킨다.
      month_day: numberOf(form, "month_day", item?.month_day ?? 1),
      every_days: numberOf(form, "every_days", item?.every_days ?? 42),
      start_date: cycle === "every" || cycle === "event" ? textOf(form, "start_date") || null : null,
      end_date: cycle === "event" ? textOf(form, "end_date") || null : null,
      once_per_day: cycle === "event" && form.has("once_per_day"),
    };
    if (item) actions.update("tasks", item.id, values);
    else {
      const active_from = gameDay(now, gameOf(game_id)?.reset_hour ?? baseHour);
      actions.add("tasks", [{ ...values, id: crypto.randomUUID(), active_from, sort_order: Date.now() }]);
    }
    onClose();
    notify("저장했습니다.");
  }

  function remove() {
    if (!item) return;
    const logs = Object.entries(data.logs[item.id] ?? {}).map(([period, count]) => ({ task_id: item.id, period, count }));
    actions.remove("tasks", item.id);
    onClose();
    notify("지웠습니다.", () => {
      actions.add("tasks", [item]);
      if (logs.length) actions.setLogs(logs);
    });
  }

  return (
    <Dialog title={item ? "할 일 수정" : "할 일 추가"} onSubmit={save} onDelete={item && remove} onClose={onClose}>
      <Field full label="이름" name="title" required maxLength={80} defaultValue={item?.title} />
      <GameSelect defaultValue={item ? item.game_id : gameId} />
      <Select label="주기" name="cycle" value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}
        options={CYCLE_ORDER.map((c) => [c, CYCLE_LABEL[c]])} />
      <Field label="목표 횟수" name="goal" type="number" required min={1} max={999} defaultValue={item?.goal ?? 1} />
      {cycle === "monthly" && (
        <Field label="매월 시작일" name="month_day" type="number" required min={1} max={28} defaultValue={item?.month_day ?? 1} />
      )}
      {cycle === "every" && (
        <Field label="며칠마다" name="every_days" type="number" required min={1} max={365} defaultValue={item?.every_days ?? 42} />
      )}
      {(cycle === "every" || cycle === "event") && (
        <Field label="시작일" name="start_date" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
      )}
      {cycle === "event" && (
        <>
          <Field label="종료일" name="end_date" type="date" min={start} defaultValue={item?.end_date ?? ""} />
          <Check label="출석형 (하루 한 번만, 목표 = 출석 일수)" name="once_per_day" defaultChecked={item?.once_per_day} />
        </>
      )}
      <Field full label="바로가기 주소" name="link" type="url" pattern="https://.*" title="https://로 시작하는 주소" placeholder="https://"
        maxLength={500} defaultValue={item?.link} />
      <Field full label="메모" name="memo" maxLength={200} defaultValue={item?.memo} />
    </Dialog>
  );
}
