import { createContext, useContext } from "react";
import type { DialogState } from "./dialogs/dialogState";
import type { Actions } from "./hooks/useHobbyData";
import type { Game, HobbyData, Task } from "./lib/types";

/** 모든 화면이 함께 쓰는 것들. App.tsx에서 만들어 내려보낸다. */
export type AppContextValue = {
  data: HobbyData;
  actions: Actions;
  now: Date;
  today: string;
  /** 지우지 않은 게임을 순서대로 */
  games: Game[];
  /** 쉬지 않는 게임의 할 일과 게임 밖 할 일을 주기 순서대로 */
  activeTasks: Task[];
  /** 게임 밖 할 일의 초기화 시각 */
  baseHour: number;
  gameOf: (id: string | null) => Game | undefined;
  openDialog: (dialog: DialogState) => void;
  notify: (message: string, undo?: () => void) => void;
};

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp은 AppContext 안에서만 쓸 수 있습니다.");
  return value;
}
