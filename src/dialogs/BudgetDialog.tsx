import { useApp } from "../AppContext";
import { Dialog } from "../components/Dialog";
import { Field, numberOf } from "../components/fields";
import { CATEGORIES } from "../lib/constants";

export function BudgetDialog({ onClose }: { onClose: () => void }) {
  const { data: { budget }, actions, notify } = useApp();

  function save(form: FormData) {
    const limits = CATEGORIES.map((c) => [c, numberOf(form, c)] as const).filter(([, limit]) => limit > 0);
    actions.setBudget({ total: numberOf(form, "total"), by_category: Object.fromEntries(limits) });
    onClose();
    notify("저장했습니다.");
  }

  return (
    <Dialog title="월 예산" onSubmit={save} onClose={onClose}>
      <Field full label="한 달 전체 예산 (원)" name="total" type="number" min={0} defaultValue={budget.total || ""} />
      {CATEGORIES.map((c) => (
        <Field key={c} label={`${c} 한도`} name={c} type="number" min={0} defaultValue={budget.by_category[c] || ""} />
      ))}
    </Dialog>
  );
}
