import { useEffect, useState } from "react";

/** 30초마다, 그리고 화면으로 돌아왔을 때 갱신되는 현재 시각. 초기화가 지나면 화면이 저절로 바뀐다. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) setNow(new Date());
    };
    const timer = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}
