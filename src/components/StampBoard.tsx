import { useState } from "react";
import { useApp } from "../AppContext";
import { WEEKDAYS } from "../lib/constants";
import { addDays, daysInMonth, formatDay, monthOf, weekdayOf } from "../lib/dates";
import { dailyRate } from "../lib/tasks";
import { Stamp } from "./Stamp";

type Props = { today: string; selected: string; onSelect: (day: string) => void };

/** 일일 숙제를 다 한 날에 도장이 찍히는 한 달 달력. 폰에서는 이번 주만 보이고 펼칠 수 있다. */
export function StampBoard({ today, selected, onSelect }: Props) {
  const { data, activeTasks } = useApp();
  const [expanded, setExpanded] = useState(false);
  const month = monthOf(selected);
  const first = `${month}-01`;
  const sunday = addDays(selected, -weekdayOf(selected));
  const offset = weekdayOf(first);

  return (
    <div className={expanded ? "sheet" : "sheet min"}>
      <div className="row sp">
        <h3>{Number(month.slice(5))}월 도장판</h3>
        <button className="txt mobile" onClick={() => setExpanded(!expanded)}>{expanded ? "이번 주만" : "한 달 보기"}</button>
      </div>
      <div className="days">
        {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
        {Array.from({ length: offset + daysInMonth(month) }, (_, i) => {
          const day = addDays(first, i - offset);
          const week = day >= sunday && day <= addDays(sunday, 6) ? " wk" : "";
          if (i < offset) return <span key={day} className={`day${week}`} />;
          const rate = dailyRate(activeTasks, data.logs, day);
          const future = day > today;
          const state = `${rate >= 1 ? " full" : ""}${day === today ? " now" : ""}${day === selected && day !== today ? " pick" : ""}`;
          return (
            <button key={day} className={`day${week}${state}`} disabled={future} onClick={() => onSelect(day)}
              aria-label={`${formatDay(day)} 일일 숙제 ${Math.round(rate * 100)}%`}>
              {!future && <Stamp rate={rate} tilt={((i * 37) % 30) - 15} />}
              <i>{Number(day.slice(8))}</i>
            </button>
          );
        })}
      </div>
    </div>
  );
}
