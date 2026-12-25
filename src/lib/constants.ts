import type { BillingCycle, Currency, Cycle } from "./types";

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export const GAME_COLORS = [
  "#e4007f", "#e8462a", "#ff9d00", "#f5cf00", "#3f9b3a",
  "#00a39b", "#1a9be8", "#2f55d4", "#7a4fd0", "#5a5560",
];
export const NO_GAME_COLOR = "#5a5560";

export const CYCLE_LABEL: Record<Cycle, string> = {
  daily: "일일", weekly: "주간", monthly: "월간", every: "N일마다", event: "기간 이벤트",
};
export const CYCLE_ORDER: Cycle[] = ["daily", "weekly", "monthly", "every", "event"];

export const SCHEDULE_TYPES = [
  "픽업·배너", "게임 이벤트", "업데이트", "생방송", "티켓팅", "예약 구매", "행사", "생일·기념일", "기타",
];

export const CATEGORIES = ["과금", "굿즈", "행사·티켓", "교통·숙박", "음반·영상·도서", "구독", "기타"];

/** unit: 환율을 몇 단위로 적는지. 엔은 관례대로 100엔 기준 */
export const CURRENCIES: Record<Currency, { label: string; unit: number }> = {
  KRW: { label: "원", unit: 1 },
  JPY: { label: "엔", unit: 100 },
  USD: { label: "달러", unit: 1 },
  CNY: { label: "위안", unit: 1 },
  TWD: { label: "대만 달러", unit: 1 },
};

export const BILLING_LABEL: Record<BillingCycle, string> = {
  month: "매월", d30: "30일마다", year: "매년",
};
