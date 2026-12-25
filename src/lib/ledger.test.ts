import { describe, expect, it } from "vitest";
import { toCsv } from "./download";
import { addMonths, dday, daysInMonth } from "./dates";
import { nextBilling, shortWon, toWon } from "./money";
import { itemsBetween, occurrences } from "./schedules";
import type { Schedule, Subscription } from "./types";

const schedule = (patch: Partial<Schedule>): Schedule => ({
  id: "s", game_id: null, title: "일정", type: "행사", start_date: "2026-12-25", end_date: null, start_time: null,
  yearly: false, expected_cost: null, paid: false, memo: "", ...patch,
});
const subscription = (patch: Partial<Subscription>): Subscription => ({
  id: "p", game_id: null, title: "월정액", category: "과금", amount: 5900, every: "month", next_on: "2027-01-31", bill_day: 31, ...patch,
});

describe("날짜", () => {
  it("없는 날은 말일로 맞춘다", () => expect(addMonths("2027-01-31", 1)).toBe("2027-02-28"));
  it("D-day", () => expect([dday("2026-12-25", "2026-12-25"), dday("2026-12-25", "2027-01-01"), dday("2026-12-25", "2026-12-24")]).toEqual(["오늘", "D-7", "D+1"]));
  it("한 달의 날 수", () => expect([daysInMonth("2028-02"), daysInMonth("2026-12")]).toEqual([29, 31]));
});

describe("금액", () => {
  it("엔은 100엔 기준 환율로 바꾼다", () => expect(toWon(1800, "JPY", 940)).toBe(16920));
  it("원화는 환율을 무시한다", () => expect(toWon(5900, "KRW", 0)).toBe(5900));
  it("차트에 짧게 적는다", () => expect([shortWon(5900), shortWon(45000), shortWon(126820)]).toEqual(["5,900", "4.5만", "13만"]));
});

describe("정기 결제", () => {
  it("31일 결제는 2월을 지나도 31일로 돌아온다", () => {
    const feb = nextBilling(subscription({}));
    expect(feb).toBe("2027-02-28");
    expect(nextBilling(subscription({ next_on: feb }))).toBe("2027-03-31");
  });
  it("30일마다", () => expect(nextBilling(subscription({ every: "d30", next_on: "2026-12-25" }))).toBe("2027-01-24"));
});

describe("일정", () => {
  it("매년 반복은 해마다 나오고 시작한 해보다 앞서지 않는다", () => {
    const birthday = schedule({ yearly: true, start_date: "2026-03-09" });
    expect(occurrences(birthday, "2025-01-01", "2028-01-01").map((o) => o.start)).toEqual(["2026-03-09", "2027-03-09"]);
  });
  it("2월 29일 생일은 평년에 28일이 된다", () => {
    const birthday = schedule({ yearly: true, start_date: "2024-02-29" });
    expect(occurrences(birthday, "2027-02-01", "2028-03-01").map((o) => o.start)).toEqual(["2027-02-28", "2028-02-29"]);
  });
  it("진행 중인 일정과 결제일을 날짜순으로 모은다", () => {
    const data = {
      schedules: [schedule({ title: "행사", start_date: "2026-12-27" }), schedule({ title: "픽업", start_date: "2026-12-20", end_date: "2026-12-30" })],
      subscriptions: [subscription({ next_on: "2026-12-26" })],
    };
    expect(itemsBetween(data, [], "2026-12-25", "2026-12-31").map((i) => i.title)).toEqual(["픽업", "월정액 결제", "행사"]);
  });
});

it("CSV는 따옴표를 감싸고 수식으로 실행되지 않게 한다", () => {
  expect(toCsv([['=1+1', '아크릴 "A"', -5]])).toBe('\ufeff"\'=1+1","아크릴 ""A""","-5"');
});
