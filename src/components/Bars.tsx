import { formatWon } from "../lib/money";
import type { Game } from "../lib/types";
import { GameDot } from "./GameDot";

type Bar = { key: string; label: string; value: number; limit?: number; game?: Game };

/** 가로 막대 목록. 한도가 있으면 한도 대비, 없으면 가장 큰 값 대비 길이로 그린다. */
export function Bars({ rows }: { rows: Bar[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="bars">
      {rows.map(({ key, label, value, limit, game }) => {
        const over = limit ? value - limit : 0;
        return (
          <div key={key}>
            <div className="row sp">
              <span>{game && <GameDot game={game} />} {label}</span>
              <span className="amt">{formatWon(value)}{limit ? <span className="mut"> / {formatWon(limit)}</span> : null}</span>
            </div>
            <div className="bar"><i className={over > 0 ? "over" : undefined} style={{ width: `${Math.min(100, (value / (limit || max)) * 100)}%` }} /></div>
            {over > 0 && <small className="mut">한도를 {formatWon(over)} 넘었습니다</small>}
          </div>
        );
      })}
    </div>
  );
}
