import { useState } from "react";
import { useApp } from "../AppContext";
import { GameTag } from "../components/GameDot";
import { WEEKDAYS } from "../lib/constants";
import { addDays, addToMonth, daysBetween, daysInMonth, dday, formatDay, formatMonth, monthOf, weekdayOf } from "../lib/dates";
import { gameStyle } from "../lib/color";
import { formatWon } from "../lib/money";
import { itemsBetween, type CalendarItem } from "../lib/schedules";
import { gameDay, statusOf } from "../lib/tasks";
import type { Schedule } from "../lib/types";

export function CalendarScreen() {
  const { data, now, today, activeTasks, baseHour, gameOf, openDialog } = useApp();
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState<string | null>(null);

  const openTasks = activeTasks.filter((t) => {
    const game = gameOf(t.game_id);
    return statusOf(t, data.logs, gameDay(now, game?.reset_hour ?? baseHour), game?.reset_weekday).total < t.goal;
  });
  const first = `${month}-01`;
  const dayCount = daysInMonth(month);
  const items = itemsBetween(data, openTasks, first, addDays(first, dayCount - 1));
  const on = (day: string) => items.filter((i) => i.start <= day && i.end >= day);
  const list = selected ? on(selected) : itemsBetween(data, openTasks, today, addDays(today, 90));

  function moveMonth(next: string) {
    setMonth(next);
    setSelected(null);
  }

  return (
    <section className="w two">
      <div>
        <div className="row sp">
          <h1>{formatMonth(month)}</h1>
          <div className="row">
            <button className="sec" aria-label="이전 달" onClick={() => moveMonth(addToMonth(month, -1))}>‹</button>
            <button className="sec" onClick={() => moveMonth(monthOf(today))}>오늘</button>
            <button className="sec" aria-label="다음 달" onClick={() => moveMonth(addToMonth(month, 1))}>›</button>
          </div>
        </div>
        <div className="days cal">
          {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
          {Array.from({ length: weekdayOf(first) }, (_, i) => <span key={`blank-${i}`} />)}
          {Array.from({ length: dayCount }, (_, i) => {
            const day = addDays(first, i);
            const mine = on(day);
            return (
              <button key={day} className={`day${day === today ? " now" : ""}${day === selected ? " pick" : ""}`} aria-pressed={day === selected}
                aria-label={`${formatDay(day)} 일정 ${mine.length}개`} onClick={() => setSelected(day === selected ? null : day)}>
                {i + 1}
                {mine.slice(0, 3).map((m) => <em key={m.key} style={gameStyle(gameOf(m.game_id))}>{m.title}</em>)}
                {mine.length > 3 && <small className="mut">+{mine.length - 3}</small>}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="row sp">
          <h2>{selected ? formatDay(selected) : "다가오는 90일"}</h2>
          <button className="pri" onClick={() => openDialog({ kind: "schedule", date: selected ?? undefined })}>일정 추가</button>
        </div>
        {selected && <button className="txt" onClick={() => setSelected(null)}>다가오는 일정 보기</button>}
        <ul className="list">
          {list.map((i) => <ItemRow key={i.key} item={i} />)}
          {list.length === 0 && (
            <li className="mut">
              {selected ? "이 날은 비어 있습니다." : "픽업 종료일, 최애 생일, 티켓팅, 굿즈 예약 마감을 적어 두면 여기에 가까운 순서로 모입니다."}
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}

/** 일정 종류에 어울리는 지출 분류 */
function categoryFor(type: string): string {
  if (type === "예약 구매") return "굿즈";
  if (type === "행사" || type === "티켓팅") return "행사·티켓";
  if (type === "픽업·배너" || type === "게임 이벤트" || type === "업데이트") return "과금";
  return "기타";
}

function ItemRow({ item }: { item: CalendarItem }) {
  const { today, gameOf, openDialog } = useApp();
  const running = item.start < item.end && item.start <= today && item.end >= today;
  const target = running ? item.end : item.start;
  const isSoon = item.end >= today && daysBetween(today, target) <= 3;
  const schedule = item.kind === "schedule" ? item.source : null;
  const cost = schedule && !schedule.paid ? schedule.expected_cost : null;

  const details = [item.label, formatDay(item.start) + (schedule?.start_time ? ` ${schedule.start_time.slice(0, 5)}` : "") + (item.end > item.start ? ` ~ ${formatDay(item.end)}` : "")];
  if (cost) details.push(`예상 ${formatWon(cost)}`);
  if (schedule?.memo) details.push(schedule.memo);

  const recordCost = (s: Schedule) =>
    openDialog({
      kind: "expense", scheduleId: s.id,
      draft: { title: s.title, original_amount: s.expected_cost ?? 0, category: categoryFor(s.type), game_id: s.game_id },
    });

  return (
    <li>
      <span className={isSoon ? "dd soon-day" : "dd"}>{running && "~"}{dday(today, target)}</span>
      <div className="grow">
        <b>{item.title}</b>
        <div className="mut"><GameTag game={gameOf(item.game_id)} />{details.join(" · ")}</div>
      </div>
      {schedule && cost && <button className="txt" onClick={() => recordCost(schedule)}>지출 기록</button>}
      <button className="txt" onClick={() => {
        if (item.kind === "schedule") openDialog({ kind: "schedule", item: item.source });
        else if (item.kind === "task") openDialog({ kind: "task", item: item.source });
        else openDialog({ kind: "subscription", item: item.source });
      }}>수정</button>
    </li>
  );
}
