import { formatMonth } from "../lib/dates";
import { formatWon, shortWon } from "../lib/money";

type Props = { months: { month: string; total: number }[]; selected: string; budget: number; onSelect: (month: string) => void };

/** 월별 지출 막대. 누르면 그 달을 보여 준다. 숫자는 고른 달과 가장 많이 쓴 달에만 붙인다. */
export function TrendChart({ months, selected, budget, onSelect }: Props) {
  const peak = Math.max(...months.map((m) => m.total));
  const max = Math.max(1, budget, peak) * 1.05;
  const at = months.findIndex((m) => m.month === selected);
  const peakAt = months.findIndex((m) => m.total === peak);
  const percent = (value: number) => `${(value / max) * 100}%`;

  return (
    <>
      <div className="trend" role="group" aria-label="월별 지출">
        {months.map(({ month, total }, i) => {
          const label = `${formatMonth(month)} ${formatWon(total)}`;
          const showValue = total > 0 && (i === at || (i === peakAt && Math.abs(i - at) > 1));
          return (
            <button key={month} aria-pressed={i === at} title={label} aria-label={label} onClick={() => onSelect(month)}>
              <i style={{ height: percent(total) }} />
              {showValue && <span style={{ bottom: `calc(${percent(total)} + 2px)` }}>{shortWon(total)}</span>}
            </button>
          );
        })}
        {budget > 0 && <div className="lim" style={{ bottom: percent(budget) }}><span>예산</span></div>}
      </div>
      <div className="xs">{months.map((m) => <span key={m.month}>{Number(m.month.slice(5))}</span>)}</div>
    </>
  );
}
