import { useApp } from "../AppContext";
import { Dialog } from "../components/Dialog";
import { Check, Field, Select, numberOf, textOf } from "../components/fields";
import { GAME_COLORS, WEEKDAYS } from "../lib/constants";
import type { Game } from "../lib/types";

export function GameDialog({ item, onClose }: { item?: Game; onClose: () => void }) {
  const { games, actions, notify } = useApp();
  const color = item?.color ?? GAME_COLORS[games.length % GAME_COLORS.length];

  function save(form: FormData) {
    const name = textOf(form, "name");
    if (!name) return;
    const values = {
      name,
      color: textOf(form, "color"),
      reset_hour: numberOf(form, "reset_hour"),
      reset_weekday: numberOf(form, "reset_weekday"),
      paused: form.has("paused"),
    };
    if (item) actions.update("games", item.id, values);
    else actions.add("games", [{ ...values, id: crypto.randomUUID(), archived: false, sort_order: Date.now() }]);
    onClose();
    notify("저장했습니다.");
  }

  function remove() {
    if (!item) return;
    // 지출 기록에 이름이 남아 있어야 해서 진짜로 지우지 않고 숨긴다.
    actions.update("games", item.id, { archived: true });
    onClose();
    notify("게임을 지웠습니다. 지출 기록은 남습니다.", () => actions.update("games", item.id, { archived: false }));
  }

  return (
    <Dialog title={item ? "게임 수정" : "게임 추가"} onSubmit={save} onDelete={item && remove} onClose={onClose}>
      <Field full label="이름" name="name" required maxLength={40} defaultValue={item?.name} />
      <div className="full">
        <span className="mut">색</span>
        <div className="swatches">
          {GAME_COLORS.map((c, i) => (
            <label key={c} style={{ background: c }}>
              <input type="radio" name="color" value={c} aria-label={`색 ${i + 1}`} defaultChecked={c === color} />
            </label>
          ))}
        </div>
      </div>
      <Select label="매일 초기화 시각" name="reset_hour" defaultValue={item?.reset_hour ?? 5}
        options={Array.from({ length: 24 }, (_, h) => [h, `${h}시`])} />
      <Select label="주간 초기화 요일" name="reset_weekday" defaultValue={item?.reset_weekday ?? 1}
        options={WEEKDAYS.map((w, i) => [i, `${w}요일`])} />
      <Check label="잠시 쉬는 중 (오늘 목록에서 숨기기)" name="paused" defaultChecked={item?.paused} />
    </Dialog>
  );
}
