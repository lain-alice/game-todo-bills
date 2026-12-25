import type { CSSProperties } from "react";
import { NO_GAME_COLOR } from "./constants";
import type { Game } from "./types";

/** 배경색 위에서 잘 읽히는 글자색 (WCAG 상대 휘도로 판단) */
export function textOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
  return luminance > 0.19 ? "#16130c" : "#fff";
}

/** CSS에서 var(--c), var(--on)으로 쓰는 게임 색 */
export function gameStyle(game: Pick<Game, "color"> | null | undefined): CSSProperties {
  const color = game?.color ?? NO_GAME_COLOR;
  return { "--c": color, "--on": textOn(color) } as CSSProperties;
}
