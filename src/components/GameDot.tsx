import { gameStyle } from "../lib/color";
import type { Game } from "../lib/types";

export const GameDot = ({ game }: { game?: Pick<Game, "color"> }) => <span className="dot" style={gameStyle(game)} />;

/** 색 점과 게임 이름. 게임이 없으면 아무것도 그리지 않는다. */
export const GameTag = ({ game }: { game?: Game }) =>
  game ? <><GameDot game={game} /> {game.name} · </> : null;
