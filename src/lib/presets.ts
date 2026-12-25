import { gameDay } from "./tasks";
import type { Cycle, Game, Task } from "./types";

type PresetTask = { title: string; cycle: Cycle; goal?: number; month_day?: number };
export type Preset = { name: string; color: string; reset_hour: number; tasks: PresetTask[] };

const daily = (title: string): PresetTask => ({ title, cycle: "daily" });
const weekly = (title: string, goal = 1): PresetTask => ({ title, cycle: "weekly", goal });

// 흔한 한국 시간 기준의 출발점이다. 공식 값과 대조한 것은 아니므로 화면에서 고칠 수 있게 안내한다.
export const PRESETS: Preset[] = [
  {
    name: "원신", color: "#00a39b", reset_hour: 5,
    tasks: [
      daily("일일 의뢰"), daily("레진 소모"), daily("HoYoLAB 출석"), weekly("주간 보스", 3),
      { title: "나선 비경", cycle: "monthly", month_day: 16 },
      { title: "현실 속 환상극", cycle: "monthly", month_day: 1 },
    ],
  },
  {
    name: "붕괴: 스타레일", color: "#7a4fd0", reset_hour: 5,
    tasks: [daily("일일 훈련"), daily("개척력 소모"), daily("HoYoLAB 출석"), weekly("전쟁의 여운", 3), weekly("시뮬레이션 우주")],
  },
  {
    name: "젠레스 존 제로", color: "#ff9d00", reset_hour: 5,
    tasks: [daily("일일 활약도"), daily("배터리 소모"), daily("HoYoLAB 출석"), weekly("주간 보스", 3), weekly("제로 공동")],
  },
  {
    name: "명조: 워더링 웨이브", color: "#5a5560", reset_hour: 5,
    tasks: [daily("일일 활약도"), daily("결정 파동 소모"), weekly("주간 보스", 3)],
  },
  {
    name: "블루 아카이브", color: "#1a9be8", reset_hour: 4,
    tasks: [daily("출석"), daily("일일 임무"), daily("AP 소모"), daily("전술대항전"), weekly("주간 임무")],
  },
  {
    name: "승리의 여신: 니케", color: "#e8462a", reset_hour: 5,
    tasks: [daily("일일 미션"), daily("전초기지 보상 받기"), weekly("주간 미션")],
  },
  {
    name: "명일방주", color: "#2f55d4", reset_hour: 4,
    tasks: [daily("일일 임무"), daily("이성 소모"), weekly("주간 임무"), weekly("섬멸 작전")],
  },
  {
    name: "우마무스메", color: "#3f9b3a", reset_hour: 5,
    tasks: [daily("데일리 미션"), daily("팀 레이스"), daily("데일리 레이스")],
  },
];

/** 고른 프리셋으로 게임과 할 일을 만든다. */
export function buildFromPresets(presets: Preset[]): { games: Game[]; tasks: Task[] } {
  const now = new Date();
  let sort_order = now.getTime(); // 하나씩 늘려서 적힌 순서를 지킨다
  const games: Game[] = [];
  const tasks: Task[] = [];
  for (const preset of presets) {
    const { name, color, reset_hour } = preset;
    const id = crypto.randomUUID();
    games.push({ id, name, color, reset_hour, reset_weekday: 1, paused: false, archived: false, sort_order: sort_order++ });
    for (const { title, cycle, goal = 1, month_day = 1 } of preset.tasks) {
      tasks.push({
        id: crypto.randomUUID(), game_id: id, title, cycle, goal, month_day, every_days: 42,
        start_date: null, end_date: null, once_per_day: false, link: "", memo: "",
        active_from: gameDay(now, reset_hour), sort_order: sort_order++,
      });
    }
  }
  return { games, tasks };
}
