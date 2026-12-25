import { useSyncExternalStore } from "react";

export const TABS = { today: "오늘", calendar: "일정", ledger: "가계부", games: "게임" } as const;
export type Tab = keyof typeof TABS;

const read = (): Tab => {
  const hash = location.hash.slice(1);
  return hash in TABS ? (hash as Tab) : "today";
};
const subscribe = (onChange: () => void) => {
  addEventListener("hashchange", onChange);
  return () => removeEventListener("hashchange", onChange);
};

/** 지금 보는 화면. 주소의 #today 같은 부분을 쓰므로 뒤로 가기와 새로고침이 그대로 된다. */
export const useTab = () => useSyncExternalStore(subscribe, read);
