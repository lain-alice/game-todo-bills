import { useApp } from "../AppContext";
import { Dialog } from "../components/Dialog";
import { Field, GameSelect, Select, numberOf, textOf } from "../components/fields";
import { BILLING_LABEL, CATEGORIES } from "../lib/constants";
import type { BillingCycle, Subscription } from "../lib/types";

export function SubscriptionDialog({ item, onClose }: { item?: Subscription; onClose: () => void }) {
  const { actions, today, notify } = useApp();

  function save(form: FormData) {
    const title = textOf(form, "title");
    if (!title) return;
    const next_on = textOf(form, "next_on");
    const values = {
      title, next_on,
      amount: Math.round(numberOf(form, "amount")),
      every: textOf(form, "every") as BillingCycle,
      category: textOf(form, "category"),
      game_id: textOf(form, "game_id") || null,
      // 날짜를 그대로 두었으면 원래 결제일(예: 31일)을 지킨다.
      bill_day: item?.next_on === next_on ? item.bill_day : Number(next_on.slice(8)),
    };
    if (item) actions.update("subscriptions", item.id, values);
    else actions.add("subscriptions", [{ ...values, id: crypto.randomUUID() }]);
    onClose();
    notify("저장했습니다.");
  }

  function remove() {
    if (!item) return;
    actions.remove("subscriptions", item.id);
    onClose();
    notify("지웠습니다.", () => actions.add("subscriptions", [item]));
  }

  return (
    <Dialog title={item ? "정기 결제 수정" : "정기 결제 추가"} onSubmit={save} onDelete={item && remove} onClose={onClose}>
      <Field full label="이름" name="title" required maxLength={80} defaultValue={item?.title} />
      <Field label="금액 (원)" name="amount" type="number" required min={0} defaultValue={item?.amount} />
      <Select label="주기" name="every" defaultValue={item?.every} options={Object.entries(BILLING_LABEL)} />
      <Field label="다음 결제일" name="next_on" type="date" required defaultValue={item?.next_on ?? today} />
      <Select label="분류" name="category" defaultValue={item?.category} options={CATEGORIES.map((c) => [c, c])} />
      <GameSelect defaultValue={item?.game_id} />
    </Dialog>
  );
}
