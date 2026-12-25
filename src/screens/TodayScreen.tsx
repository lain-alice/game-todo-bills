import { useState } from "react";
import { useApp } from "../AppContext";
import { GameDot } from "../components/GameDot";
import { PresetPicker } from "../components/PresetPicker";
import { StampBoard } from "../components/StampBoard";
import { TaskRow } from "../components/TaskRow";
import { gameStyle } from "../lib/color";
import { addDays, dday, formatDay } from "../lib/dates";
import { itemsBetween } from "../lib/schedules";
import { gameDay, isOpen, stampStreak, statusOf, timeLeft } from "../lib/tasks";
import type { Game } from "../lib/types";

const NO_GAME = "none";

export function TodayScreen() {
  const { data, actions, now, today, games, activeTasks, baseHour, gameOf, openDialog, notify } = useApp();
  const [pastDay, setPastDay] = useState<string | null>(null); // 지난 날짜의 기록을 고치는 중이면 그 날짜
  const [filter, setFilter] = useState<string | null>(null);
  const [hideDone, setHideDone] = useState(false);

  const baseDay = gameDay(now, baseHour);
  const day = pastDay ?? baseDay;

  // 할 일마다 자기 게임의 "오늘"로 상태를 계산해 둔다.
  const rows = activeTasks
    .map((task) => {
      const game = gameOf(task.game_id);
      const taskDay = pastDay ?? gameDay(now, game?.reset_hour ?? baseHour);
      return { task, day: taskDay, status: statusOf(task, data.logs, taskDay, game?.reset_weekday) };
    })
    .filter(({ task, day }) => isOpen(task, day));
  const doneCount = rows.filter((r) => r.status.done).length;
  const daily = rows.filter((r) => r.task.cycle === "daily");
  const dailyLeft = daily.filter((r) => !r.status.done).length;
  const streak = stampStreak(activeTasks, data.logs, baseDay);

  const playing = games.filter((g) => !g.paused);
  const isEmpty = games.length === 0 && data.tasks.length === 0;
  const openTasks = rows.filter((r) => r.status.total < r.task.goal).map((r) => r.task);
  const soon = itemsBetween(data, openTasks, today, addDays(today, 7)).slice(0, 3);

  function completeDaily(targets: typeof rows) {
    const log = (count: (r: (typeof rows)[number]) => number) =>
      targets.map((r) => ({ task_id: r.task.id, period: r.status.key, count: count(r) }));
    actions.setLogs(log((r) => r.task.goal));
    notify(`일일 숙제 ${targets.length}개를 완료했습니다.`, () => actions.setLogs(log((r) => r.status.count)));
  }

  function renderGroup(game?: Game) {
    const mine = rows.filter((r) => gameOf(r.task.game_id)?.id === game?.id);
    if (!game && mine.length === 0) return null;
    const shown = hideDone ? mine.filter((r) => !r.status.done) : mine;
    const left = mine.filter((r) => r.task.cycle === "daily" && !r.status.done);
    const resetHour = game?.reset_hour ?? baseHour;
    return (
      <article className="game" key={game?.id ?? NO_GAME}>
        <header style={gameStyle(game)}>
          <div className="grow">
            <h3>{game?.name ?? "게임 밖 덕질"}</h3>
            <small>{pastDay ? formatDay(pastDay) : `일일 초기화까지 ${timeLeft(now, addDays(gameDay(now, resetHour), 1), resetHour)}`}</small>
          </div>
          {left.length > 0 && <button onClick={() => completeDaily(left)}>일일 모두 완료</button>}
        </header>
        <ul>
          {shown.map((r) => (
            <TaskRow key={r.task.id} task={r.task} day={r.day} resetHour={resetHour} resetWeekday={game?.reset_weekday} isPast={pastDay !== null} />
          ))}
          {shown.length === 0 && <li className="t mut">{mine.length ? "남은 숙제가 없습니다." : "아직 할 일이 없습니다."}</li>}
        </ul>
        <button className="txt" onClick={() => openDialog({ kind: "task", gameId: game?.id })}>할 일 추가</button>
      </article>
    );
  }

  return (
    <>
      <section className="band">
        <div className="w hero">
          <div>
            <h1>{formatDay(day)}{pastDay && " 기록"}</h1>
            {isEmpty ? (
              <p className="lead">하는 게임을 고르면 출석과 숙제 목록이 채워지고, 일일 숙제를 끝낸 날마다 도장이 찍힙니다.</p>
            ) : (
              <>
                <p className="big">{doneCount}/{rows.length}</p>
                <p>
                  {dailyLeft > 0 ? `일일 숙제가 ${dailyLeft}개 남았습니다.` : daily.length > 0 ? "일일 숙제를 모두 끝냈습니다." : "일일 숙제를 추가해 보세요."}
                  {streak > 1 && ` 도장 ${streak}일 연속.`}
                </p>
              </>
            )}
            {pastDay ? (
              <button className="pri lead" onClick={() => setPastDay(null)}>오늘로 돌아가기</button>
            ) : soon.length > 0 && (
              <ul className="soon">
                {soon.map((i) => <li key={i.key}><b>{i.start < today ? "진행 중" : dday(today, i.start)}</b> {i.title}</li>)}
              </ul>
            )}
          </div>
          <StampBoard today={baseDay} selected={day} onSelect={(d) => setPastDay(d === baseDay || d === pastDay ? null : d)} />
        </div>
      </section>

      <section className="w">
        {isEmpty ? (
          <div className="empty">
            <h2>어떤 게임을 하고 있나요?</h2>
            <p>여러 개를 골라 한 번에 추가할 수 있습니다.</p>
            <PresetPicker />
          </div>
        ) : (
          <>
            <div className="row sp">
              <div className="row">
                <button className="chip" aria-pressed={filter === null} onClick={() => setFilter(null)}>전체</button>
                {playing.map((g) => (
                  <button key={g.id} className="chip" aria-pressed={filter === g.id} onClick={() => setFilter(g.id)}><GameDot game={g} />{g.name}</button>
                ))}
                <button className="chip" aria-pressed={filter === NO_GAME} onClick={() => setFilter(NO_GAME)}>게임 밖</button>
              </div>
              <button className="chip" aria-pressed={hideDone} onClick={() => setHideDone(!hideDone)}>끝낸 것 숨기기</button>
            </div>
            <div className="cols">
              {[...playing, undefined].filter((g) => filter === null || (g?.id ?? NO_GAME) === filter).map(renderGroup)}
            </div>
            <button className="sec" onClick={() => openDialog({ kind: "task", gameId: filter === NO_GAME ? null : filter })}>할 일 추가</button>
          </>
        )}
      </section>
    </>
  );
}
