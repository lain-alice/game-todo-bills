import { useState } from "react";
import { useApp } from "../AppContext";
import { Dialog } from "../components/Dialog";
import { Check, Field, GameSelect, Select, numberOf, textOf } from "../components/fields";
import { SCHEDULE_TYPES } from "../lib/constants";
import type { Schedule } from "../lib/types";

export function ScheduleDialog({ item, date, onClose }: { item?: Schedule; date?: string; onClose: () => void }) {
  const { actions, today, notify } = useApp();
  const [start, setStart] = useState(item?.start_date ?? date ?? today);

  function save(form: FormData) {
    const title = textOf(form, "title");
    if (!title) return;
    const values = {
      title,
      type: textOf(form, "type"),
      game_id: textOf(form, "game_id") || null,
      start_date: start,
      end_date: textOf(form, "end_date") || null,
      start_time: textOf(form, "start_time") || null,
      expected_cost: numberOf(form, "expected_cost") || null,
      yearly: form.has("yearly"),
      memo: textOf(form, "memo"),
    };
    if (item) actions.update("schedules", item.id, values);
    else actions.add("schedules", [{ ...values, id: crypto.randomUUID(), paid: false }]);
    onClose();
    notify("저장했습니다.");
  }

  function remove() {
    if (!item) return;
    actions.remove("schedules", item.id);
    onClose();
    notify("지웠습니다.", () => actions.add("schedules", [item]));
  }

  return (
    <Dialog title={item ? "일정 수정" : "일정 추가"} onSubmit={save} onDelete={item && remove} onClose={onClose}>
      <Field full label="이름" name="title" required maxLength={80} defaultValue={item?.title} />
      <Select label="종류" name="type" defaultValue={item?.type} options={SCHEDULE_TYPES.map((t) => [t, t])} />
      <GameSelect defaultValue={item?.game_id} />
      <Field label="날짜" name="start_date" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
      <Field label="종료일 (하루면 비움)" name="end_date" type="date" min={start} defaultValue={item?.end_date ?? ""} />
      <Field label="시각" name="start_time" type="time" defaultValue={item?.start_time?.slice(0, 5)} />
      <Field label="예상 비용 (원)" name="expected_cost" type="number" min={0} defaultValue={item?.expected_cost ?? ""} />
      <Check label="매년 반복" name="yearly" defaultChecked={item?.yearly} />
      <Field full label="메모" name="memo" maxLength={200} defaultValue={item?.memo} />
    </Dialog>
  );
}
