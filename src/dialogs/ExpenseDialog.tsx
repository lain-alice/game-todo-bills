import { useState } from "react";
import { useApp } from "../AppContext";
import { Dialog } from "../components/Dialog";
import { Field, GameSelect, Select, numberOf, textOf } from "../components/fields";
import { CATEGORIES, CURRENCIES } from "../lib/constants";
import { formatDay } from "../lib/dates";
import { byRecent, formatNumber, formatWon, toWon } from "../lib/money";
import type { Currency, Expense } from "../lib/types";

type Props = { item?: Expense; draft?: Partial<Expense>; scheduleId?: string; onClose: () => void };

/** 최근에 쓴 항목을 누르면 그 값으로 폼을 새로 만든다. key가 바뀌면 React가 입력 칸을 처음부터 다시 그린다. */
export function ExpenseDialog({ draft, ...props }: Props) {
  const [reused, setReused] = useState<Expense>();
  const initial = reused
    ? { title: reused.title, original_amount: reused.original_amount, currency: reused.currency, rate: reused.rate, category: reused.category, game_id: reused.game_id }
    : draft;
  return <ExpenseForm key={reused?.id} {...props} initial={props.item ?? initial ?? {}} onReuse={setReused} />;
}

function ExpenseForm({ item, initial, scheduleId, onReuse, onClose }: Omit<Props, "draft"> & {
  initial: Partial<Expense>;
  onReuse: (expense: Expense) => void;
}) {
  const { data, actions, today, notify } = useApp();
  const [amount, setAmount] = useState(String(initial.original_amount ?? ""));
  const [currency, setCurrency] = useState<Currency>(initial.currency ?? "KRW");
  const [rate, setRate] = useState(String(initial.rate ?? ""));
  const [day, setDay] = useState(initial.spent_on ?? today);
  const [showMore, setShowMore] = useState(Boolean(item) || currency !== "KRW");

  const recent = data.expenses.toSorted(byRecent);
  const titles = [...new Set(recent.map((e) => e.title))];
  const isForeign = currency !== "KRW";
  const won = toWon(Number(amount), currency, Number(rate));

  function changeCurrency(next: Currency) {
    setCurrency(next);
    // 지난번에 쓴 환율을 채워 준다.
    setRate(next === "KRW" ? "" : String(recent.find((e) => e.currency === next)?.rate ?? ""));
  }

  function save(form: FormData) {
    const category = textOf(form, "category");
    const values = {
      title: textOf(form, "title") || category,
      category,
      game_id: textOf(form, "game_id") || null,
      amount: won,
      original_amount: Number(amount),
      currency,
      rate: isForeign ? numberOf(form, "rate") : 1,
      spent_on: day,
      memo: textOf(form, "memo"),
    };
    if (item) actions.update("expenses", item.id, values);
    else actions.add("expenses", [{ ...values, id: crypto.randomUUID(), created_at: new Date().toISOString() }]);
    if (scheduleId) actions.update("schedules", scheduleId, { paid: true });
    onClose();
    notify(`${formatWon(won)} 기록했습니다.`);
  }

  function remove() {
    if (!item) return;
    actions.remove("expenses", item.id);
    onClose();
    notify("지웠습니다.", () => actions.add("expenses", [item]));
  }

  return (
    <Dialog title={item ? "지출 수정" : "지출 추가"} onSubmit={save} onDelete={item && remove} onClose={onClose}
      before={!item && titles.length > 0 && (
        <div className="row recent">
          <span className="mut">최근 항목</span>
          {titles.slice(0, 5).map((t) => (
            <button key={t} type="button" className="chip" onClick={() => onReuse(recent.find((e) => e.title === t)!)}>{t}</button>
          ))}
        </div>
      )}>
      <div className="full">
        <Field label="금액" name="amount" type="number" required min={0} step="any" inputMode="decimal" placeholder="0" data-autofocus
          className="amount-input" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <p className="mut amount-text">
          {isForeign
            ? `${formatNumber(Number(amount))}${CURRENCIES[currency].label}${won ? ` = ${formatWon(won)}` : ""}`
            : Number(amount) > 0 && formatWon(won)}
        </p>
      </div>
      <div className="full">
        <span className="mut">분류</span>
        <div className="choices">
          {CATEGORIES.map((c) => (
            <label key={c}>
              <input type="radio" name="category" value={c} defaultChecked={c === (initial.category ?? "과금")} />{c}
            </label>
          ))}
        </div>
      </div>
      <Field full label="이름 (비우면 분류 이름으로 저장)" name="title" maxLength={80} list="titles" defaultValue={initial.title} />
      <datalist id="titles">{titles.slice(0, 60).map((t) => <option key={t} value={t} />)}</datalist>

      {/* 접힌 채로 값이 빠지면 브라우저가 안내할 곳을 못 찾으므로 먼저 펼친다. */}
      <details className="full" open={showMore} onToggle={(e) => setShowMore(e.currentTarget.open)} onInvalidCapture={() => setShowMore(true)}>
        <summary>
          <b>자세히</b>
          <span className="mut">{day === today ? "오늘" : day && formatDay(day)}{isForeign && ` · ${CURRENCIES[currency].label}`}</span>
        </summary>
        <div className="more">
          <Field label="날짜" name="spent_on" type="date" required value={day} onChange={(e) => setDay(e.target.value)} />
          <GameSelect defaultValue={initial.game_id} />
          <Select label="통화" name="currency" value={currency} onChange={(e) => changeCurrency(e.target.value as Currency)}
            options={Object.entries(CURRENCIES).map(([code, c]) => [code, c.label])} />
          {isForeign && (
            <Field label={`환율 (${CURRENCIES[currency].unit}${CURRENCIES[currency].label}당 원)`} name="rate" type="number"
              required min={0.0001} step="any" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
          )}
          <Field full label="메모" name="memo" maxLength={200} defaultValue={initial.memo} />
        </div>
      </details>
    </Dialog>
  );
}
