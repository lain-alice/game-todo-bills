import { useRef, type ChangeEvent } from "react";
import { useApp } from "../AppContext";
import { PresetPicker } from "../components/PresetPicker";
import { gameStyle } from "../lib/color";
import { CYCLE_LABEL, CYCLE_ORDER, WEEKDAYS } from "../lib/constants";
import { formatDay } from "../lib/dates";
import { downloadFile } from "../lib/download";
import { supabase } from "../lib/supabase";
import type { Game, Task } from "../lib/types";

/** 할 일을 한 줄로 설명한다. 예) 월간 · 매월 16일 시작 · 목표 3회 */
function describe(t: Task): string {
  const parts = [t.cycle === "every" ? `${t.every_days}일마다` : CYCLE_LABEL[t.cycle]];
  if (t.cycle === "monthly") parts.push(`매월 ${t.month_day}일 시작`);
  if (t.cycle === "event") parts.push(t.end_date ? `${formatDay(t.end_date)}까지` : "기한 없음");
  if (t.goal > 1) parts.push(`목표 ${t.goal}${t.once_per_day ? "일" : "회"}`);
  return parts.join(" · ");
}

export function GamesScreen({ email }: { email?: string }) {
  const { data, actions, games, openDialog } = useApp();
  const tasks = data.tasks.toSorted((a, b) => CYCLE_ORDER.indexOf(a.cycle) - CYCLE_ORDER.indexOf(b.cycle) || a.sort_order - b.sort_order);

  /** 바로 위의 것과 순서를 맞바꾼다. */
  function moveUp<T extends Game | Task>(key: "games" | "tasks", list: T[], item: T) {
    const above = list[list.indexOf(item) - 1];
    if (!above) return;
    actions.update(key, item.id, { sort_order: above.sort_order });
    actions.update(key, above.id, { sort_order: item.sort_order });
  }

  function renderGame(game?: Game) {
    const mine = tasks.filter((t) => t.game_id === (game?.id ?? null));
    return (
      <article className="game" key={game?.id ?? "none"}>
        <header style={gameStyle(game)}>
          <div className="grow">
            <h3>{game?.name ?? "게임 밖 덕질"}</h3>
            <small>
              {game ? `${game.paused ? "쉬는 중 · " : ""}매일 ${game.reset_hour}시, 매주 ${WEEKDAYS[game.reset_weekday]}요일 초기화` : "라디오 청취, 팬카페 출석, 투표 등"}
            </small>
          </div>
          {game && (
            <>
              <button aria-label={`${game.name} 위로`} onClick={() => moveUp("games", games, game)}>↑</button>
              <button onClick={() => openDialog({ kind: "game", item: game })}>수정</button>
            </>
          )}
        </header>
        <ul>
          {mine.map((t) => (
            <li className="t" key={t.id}>
              <div className="n"><span>{t.title}</span><small>{describe(t)}</small></div>
              <button className="step" aria-label={`${t.title} 위로`} onClick={() => moveUp("tasks", mine.filter((m) => m.cycle === t.cycle), t)}>↑</button>
              <button className="txt" onClick={() => openDialog({ kind: "task", item: t })}>수정</button>
            </li>
          ))}
        </ul>
        <button className="txt" onClick={() => openDialog({ kind: "task", gameId: game?.id })}>할 일 추가</button>
      </article>
    );
  }

  return (
    <section className="w">
      <h1>게임과 할 일</h1>
      <div className="cols">{[...games, undefined].map(renderGame)}</div>
      <div className="empty"><h2>게임 추가</h2><PresetPicker /></div>
      <BackupSection />
      <h2 className="next">계정</h2>
      <p className="mut">{email}</p>
      {/* local: 이 브라우저에서만 로그아웃한다. 다른 기기와 monthly-bills는 그대로 둔다. */}
      <button className="sec" onClick={() => void supabase.auth.signOut({ scope: "local" })}>로그아웃</button>
    </section>
  );
}

function BackupSection() {
  const { data, actions, today, notify } = useApp();
  const input = useRef<HTMLInputElement>(null);

  async function exportBackup() {
    const { toBackupJson } = await import("../lib/backup");
    downloadFile(`덕질수첩-${today}.json`, toBackupJson(data), "application/json");
  }

  async function restore(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 파일을 다시 골라도 동작하게
    if (!file) return;
    try {
      const { parseBackup } = await import("../lib/backup"); // 파일 검사 코드는 쓸 때만 내려받는다
      const backup = await parseBackup(await file.text());
      actions.restore(backup);
      const count = backup.games.length + backup.tasks.length + backup.schedules.length + backup.expenses.length + backup.subscriptions.length;
      notify(`${count}개 항목을 불러왔습니다.`);
    } catch (error) {
      console.error("backup", error);
      notify("덕질 수첩 백업 파일이 아니거나 내용이 올바르지 않습니다.");
    }
  }

  return (
    <>
      <h2 className="next">백업</h2>
      <p className="mut">
        모든 기록을 파일 하나로 내보내고, 그 파일로 되돌릴 수 있습니다. 불러오면 같은 항목은 파일의 내용으로 바뀝니다.
        이전 덕질 수첩(Claude 아티팩트)의 백업 파일도 불러올 수 있습니다.
      </p>
      <div className="row">
        <button className="sec" onClick={() => void exportBackup()}>백업 내보내기</button>
        <button className="sec" onClick={() => input.current?.click()}>백업 불러오기</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => void restore(e)} />
      </div>
    </>
  );
}
