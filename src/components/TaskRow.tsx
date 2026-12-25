import { useState } from "react";
import { useApp } from "../AppContext";
import { CYCLE_LABEL } from "../lib/constants";
import { dday } from "../lib/dates";
import { statusOf, timeLeft } from "../lib/tasks";
import type { Task } from "../lib/types";
import { Stamp } from "./Stamp";

type Props = { task: Task; day: string; resetHour: number; resetWeekday?: number; isPast: boolean };

export function TaskRow({ task, day, resetHour, resetWeekday, isPast }: Props) {
  const { data, actions, now, notify } = useApp();
  const [justDone, setJustDone] = useState(false);
  const status = statusOf(task, data.logs, day, resetWeekday);

  function setCount(count: number) {
    const max = status.single ? 1 : task.goal;
    const next = Math.min(max, Math.max(0, count));
    setJustDone(next >= max);
    actions.setLogs([{ task_id: task.id, period: status.key, count: next }]);
  }

  function toggle() {
    if (status.single && status.done && status.count === 0) return notify("이미 목표 출석을 채웠습니다.");
    setCount(status.done ? 0 : status.single ? 1 : task.goal);
  }

  const details = [task.cycle === "every" ? `${task.every_days}일마다` : CYCLE_LABEL[task.cycle]];
  if (task.cycle === "event") {
    if (task.end_date) details.push(task.end_date === day ? "오늘 종료" : dday(day, task.end_date));
    if (task.once_per_day) details.push(`출석 ${status.total}/${task.goal}일`);
  } else if (task.cycle !== "daily" && !isPast && status.next) {
    details.push(`${timeLeft(now, status.next, resetHour)} 남음`);
  }
  if (task.memo) details.push(task.memo);

  return (
    <li className={status.done ? "t ok" : "t"}>
      <button className={justDone ? "ck pop" : "ck"} role="checkbox" aria-checked={status.done} aria-label={task.title} onClick={toggle}>
        <Stamp rate={status.done ? 1 : 0} star />
      </button>
      <div className="n">
        <span>{task.title}</span>
        <small>
          {details.join(" · ")}
          {task.link && <> <a href={task.link} target="_blank" rel="noopener noreferrer">열기</a></>}
        </small>
      </div>
      {!status.single && (
        <>
          <button className="step" aria-label={`${task.title} 1 빼기`} onClick={() => setCount(status.count - 1)}>−</button>
          <span className="count">{status.count}/{task.goal}</span>
          <button className="step" aria-label={`${task.title} 1 더하기`} onClick={() => setCount(status.count + 1)}>+</button>
        </>
      )}
    </li>
  );
}
