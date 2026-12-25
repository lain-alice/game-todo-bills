import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { useApp } from "../AppContext";

type Common = { label: ReactNode; full?: boolean };

export const Field = ({ label, full, ...input }: Common & InputHTMLAttributes<HTMLInputElement>) => (
  <label className={full ? "full" : undefined}>
    <span>{label}</span>
    <input autoComplete="off" {...input} />
  </label>
);

export const Select = ({ label, full, options, ...select }: Common & { options: [string | number, string][] } & SelectHTMLAttributes<HTMLSelectElement>) => (
  <label className={full ? "full" : undefined}>
    <span>{label}</span>
    <select {...select}>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  </label>
);

export const Check = ({ label, ...input }: Common & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="cb full"><input type="checkbox" {...input} />{label}</label>
);

export function GameSelect(props: { defaultValue?: string | null }) {
  const { games } = useApp();
  return (
    <Select label="게임" name="game_id" defaultValue={props.defaultValue ?? ""}
      options={[["", "게임 밖 / 공통"], ...games.map((g): [string, string] => [g.id, g.name])]} />
  );
}

/** 폼에서 값 꺼내기 */
export const textOf = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
export const numberOf = (form: FormData, name: string, fallback = 0) => {
  const value = textOf(form, name);
  return value === "" ? fallback : Number(value);
};
