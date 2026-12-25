import { useState } from "react";
import { useApp } from "../AppContext";
import { PRESETS, buildFromPresets } from "../lib/presets";
import { GameDot } from "./GameDot";

/** 게임을 골라 기본 할 일과 함께 한 번에 추가한다. */
export function PresetPicker() {
  const { games, actions, notify, openDialog } = useApp();
  const [picked, setPicked] = useState<string[]>([]);
  const owned = new Set(games.map((g) => g.name));
  const available = PRESETS.filter((p) => !owned.has(p.name));

  const toggle = (name: string) =>
    setPicked((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));

  function addPicked() {
    const built = buildFromPresets(available.filter((p) => picked.includes(p.name)));
    actions.add("games", built.games);
    actions.add("tasks", built.tasks);
    setPicked([]);
    notify(`게임 ${built.games.length}개를 추가했습니다.`);
  }

  return (
    <>
      <div className="row">
        {available.map((p) => (
          <button key={p.name} className="chip" aria-pressed={picked.includes(p.name)} onClick={() => toggle(p.name)}>
            <GameDot game={p} />{p.name}
          </button>
        ))}
      </div>
      <div className="row picker-actions">
        {picked.length > 0 && <button className="pri" onClick={addPicked}>고른 게임 {picked.length}개 추가</button>}
        <button className="sec" onClick={() => openDialog({ kind: "game" })}>다른 게임 직접 추가</button>
      </div>
      <p className="mut">기본 할 일과 초기화 시각은 흔한 한국 시간 기준의 출발점입니다. 하시는 서버에 맞게 고쳐 쓰세요.</p>
    </>
  );
}
