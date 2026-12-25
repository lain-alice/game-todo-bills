import { useState } from "react";
import { useApp } from "../AppContext";
import { Bars } from "../components/Bars";
import { GameTag } from "../components/GameDot";
import { TrendChart } from "../components/TrendChart";
import { BILLING_LABEL, CATEGORIES, CURRENCIES } from "../lib/constants";
import { addToMonth, daysBetween, daysInMonth, dday, formatDay, formatMonth, monthOf } from "../lib/dates";
import { downloadFile, toCsv } from "../lib/download";
import { byRecent, formatNumber, formatWon, nextBilling, sumAmount } from "../lib/money";
import type { Expense, Subscription } from "../lib/types";

export function LedgerScreen() {
  const { data, today } = useApp();
  const [month, setMonth] = useState(monthOf(today));
  const expenses = data.expenses.toSorted(byRecent);
  const inMonth = (m: string) => expenses.filter((e) => monthOf(e.spent_on) === m);

  return (
    <>
      <Summary month={month} spent={sumAmount(inMonth(month))} lastSpent={sumAmount(inMonth(addToMonth(month, -1)))} onMonth={setMonth} />
      <section className="w two">
        <Breakdown expenses={inMonth(month)} />
        <div>
          <Trend month={month} expenses={expenses} onMonth={setMonth} />
          <Subscriptions />
        </div>
      </section>
      <History month={month} expenses={expenses} />
    </>
  );
}

function Summary({ month, spent, lastSpent, onMonth }: { month: string; spent: number; lastSpent: number; onMonth: (m: string) => void }) {
  const { data, today, openDialog } = useApp();
  const budget = data.budget.total;
  const planned =
    data.subscriptions.filter((s) => monthOf(s.next_on) === month).reduce((sum, s) => sum + s.amount, 0) +
    data.schedules.filter((s) => !s.paid && monthOf(s.start_date) === month).reduce((sum, s) => sum + (s.expected_cost ?? 0), 0);
  const free = budget - spent - planned;
  const daysLeft = daysBetween(today, `${month}-${daysInMonth(month)}`) + 1;

  const sentences = [
    !budget ? "월 예산을 정하면 남은 금액을 보여 줍니다."
      : spent > budget ? `예산 ${formatWon(budget)}을 ${formatWon(spent - budget)} 넘었습니다.`
      : `예산 ${formatWon(budget)} 중 ${formatWon(budget - spent)} 남음.`,
  ];
  if (planned) sentences.push(`예정된 지출 ${formatWon(planned)}.`);
  if (budget && free > 0 && month === monthOf(today)) sentences.push(`하루 ${formatWon(free / daysLeft)}꼴로 쓸 수 있습니다.`);
  if (lastSpent) sentences.push(`지난달보다 ${formatWon(Math.abs(spent - lastSpent))} ${spent >= lastSpent ? "더" : "덜"} 썼습니다.`);

  return (
    <section className="band">
      <div className="w">
        <div className="row sp">
          <h1>{formatMonth(month)} 덕질 비용</h1>
          <div className="row">
            <button className="sec" aria-label="이전 달" onClick={() => onMonth(addToMonth(month, -1))}>‹</button>
            <button className="sec" aria-label="다음 달" onClick={() => onMonth(addToMonth(month, 1))}>›</button>
          </div>
        </div>
        <p className="big money">{formatWon(spent)}</p>
        {budget > 0 && <div className="bar"><i className={spent > budget ? "over" : undefined} style={{ width: `${Math.min(100, (spent / budget) * 100)}%` }} /></div>}
        <div className="row sp">
          <p>{sentences.join(" ")}</p>
          <div className="row">
            <button className="pri" onClick={() => openDialog({ kind: "expense" })}>지출 기록</button>
            <button className="sec" onClick={() => openDialog({ kind: "budget" })}>예산 정하기</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Breakdown({ expenses }: { expenses: Expense[] }) {
  const { data, gameOf } = useApp();
  const limits = data.budget.by_category;
  const categories = CATEGORIES
    .map((c) => ({ key: c, label: c, value: sumAmount(expenses.filter((e) => e.category === c)), limit: limits[c] }))
    .filter((r) => r.value > 0 || r.limit)
    .sort((a, b) => b.value - a.value);
  const gameIds = [...new Set(expenses.map((e) => e.game_id).filter((id) => id !== null))];
  const byGame = gameIds
    .map((id) => ({ key: id, label: gameOf(id)?.name ?? "지운 게임", game: gameOf(id), value: sumAmount(expenses.filter((e) => e.game_id === id)) }))
    .sort((a, b) => b.value - a.value);

  return (
    <div>
      <h2>어디에 썼나</h2>
      {categories.length > 0 ? <Bars rows={categories} /> : <p className="mut">지출을 기록하면 과금, 굿즈, 행사로 나뉘어 보입니다.</p>}
      {byGame.length > 0 && <><h2 className="next">게임별</h2><Bars rows={byGame} /></>}
    </div>
  );
}

function Trend({ month, expenses, onMonth }: { month: string; expenses: Expense[]; onMonth: (m: string) => void }) {
  const { data, today } = useApp();
  const thisMonth = monthOf(today);
  // 최근 12개월을 보여 주다가, 그 밖의 달을 고르면 그 달이 끝에 오게 옮긴다.
  const last = month > thisMonth || month < addToMonth(thisMonth, -11) ? month : thisMonth;
  const months = Array.from({ length: 12 }, (_, i) => {
    const m = addToMonth(last, i - 11);
    return { month: m, total: sumAmount(expenses.filter((e) => monthOf(e.spent_on) === m)) };
  });
  const year = month.slice(0, 4);
  return (
    <>
      <div className="row sp">
        <h2>{last === thisMonth ? "최근 12개월" : `${formatMonth(last)}까지 12개월`}</h2>
        <span className="mut">{year}년 합계 {formatWon(sumAmount(expenses.filter((e) => e.spent_on.startsWith(year))))}</span>
      </div>
      <TrendChart months={months} selected={month} budget={data.budget.total} onSelect={onMonth} />
    </>
  );
}

function Subscriptions() {
  const { data, actions, today, openDialog, notify } = useApp();

  function pay(s: Subscription) {
    const id = crypto.randomUUID();
    actions.add("expenses", [{
      id, title: s.title, category: s.category, game_id: s.game_id, amount: s.amount, original_amount: s.amount,
      currency: "KRW", rate: 1, spent_on: today, memo: "", created_at: new Date().toISOString(),
    }]);
    actions.update("subscriptions", s.id, { next_on: nextBilling(s) });
    notify(`${formatWon(s.amount)} 기록했습니다.`, () => {
      actions.remove("expenses", id);
      actions.update("subscriptions", s.id, { next_on: s.next_on });
    });
  }

  return (
    <>
      <div className="row sp next">
        <h2>정기 결제</h2>
        <button className="txt" onClick={() => openDialog({ kind: "subscription" })}>추가</button>
      </div>
      <ul className="list">
        {data.subscriptions.toSorted((a, b) => a.next_on.localeCompare(b.next_on)).map((s) => (
          <li key={s.id}>
            <span className={daysBetween(today, s.next_on) <= 3 ? "dd soon-day" : "dd"}>{dday(today, s.next_on)}</span>
            <div className="grow"><b>{s.title}</b><div className="mut">{formatWon(s.amount)} · {BILLING_LABEL[s.every]}</div></div>
            <button className="txt" onClick={() => pay(s)}>결제함</button>
            <button className="txt" onClick={() => openDialog({ kind: "subscription", item: s })}>수정</button>
          </li>
        ))}
        {data.subscriptions.length === 0 && <li className="mut">월정액, 배틀패스, 팬클럽 회비를 넣어 두면 결제일을 알려 줍니다.</li>}
      </ul>
    </>
  );
}

const MAX_ROWS = 300;

function History({ month, expenses }: { month: string; expenses: Expense[] }) {
  const { gameOf, openDialog } = useApp();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const q = query.trim().toLowerCase();
  const found = expenses.filter((e) =>
    (q ? [e.title, e.memo, e.category, gameOf(e.game_id)?.name].join(" ").toLowerCase().includes(q) : monthOf(e.spent_on) === month) &&
    (!category || e.category === category),
  );

  function exportCsv() {
    const rows = expenses.map((e) => [e.spent_on, e.title, e.category, gameOf(e.game_id)?.name ?? "", e.amount, e.original_amount, e.currency, e.memo]);
    downloadFile("덕질가계부.csv", toCsv([["날짜", "내용", "분류", "게임", "금액(원)", "원래 금액", "통화", "메모"], ...rows]), "text/csv");
  }

  return (
    <section className="w">
      <div className="row sp"><h2>지출 내역</h2><button className="txt" onClick={exportCsv}>CSV로 내보내기</button></div>
      <div className="row filters">
        <input type="search" placeholder="전체 기간 검색" aria-label="지출 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="분류" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">모든 분류</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {(q || category) && <p className="mut">{q && "전체 기간에서 "}{found.length}건, {formatWon(sumAmount(found))}</p>}
      <ul className="list">
        {found.slice(0, MAX_ROWS).map((e) => (
          <li key={e.id}>
            <div className="grow">
              <b>{e.title}</b>
              <div className="mut">
                <GameTag game={gameOf(e.game_id)} />
                {[formatDay(e.spent_on), e.category, e.currency !== "KRW" && formatNumber(e.original_amount) + CURRENCIES[e.currency].label, e.memo].filter(Boolean).join(" · ")}
              </div>
            </div>
            <span className="amt">{formatWon(e.amount)}</span>
            <button className="txt" onClick={() => openDialog({ kind: "expense", item: e })}>수정</button>
          </li>
        ))}
        {found.length > MAX_ROWS && <li className="mut">최근 {MAX_ROWS}건만 보여 줍니다. 검색으로 좁혀 보세요.</li>}
        {found.length === 0 && <li className="mut">{q || category ? "맞는 기록이 없습니다." : "이 달에는 아직 쓴 돈이 없습니다."}</li>}
      </ul>
    </section>
  );
}
