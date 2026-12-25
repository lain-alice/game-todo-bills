import { BudgetDialog } from "./BudgetDialog";
import type { DialogState } from "./dialogState";
import { ExpenseDialog } from "./ExpenseDialog";
import { GameDialog } from "./GameDialog";
import { ScheduleDialog } from "./ScheduleDialog";
import { SubscriptionDialog } from "./SubscriptionDialog";
import { TaskDialog } from "./TaskDialog";

/** 열린 입력 창을 하나 골라 보여 준다. */
export function DialogHost({ dialog, onClose }: { dialog: DialogState | null; onClose: () => void }) {
  switch (dialog?.kind) {
    case "game": return <GameDialog {...dialog} onClose={onClose} />;
    case "task": return <TaskDialog {...dialog} onClose={onClose} />;
    case "schedule": return <ScheduleDialog {...dialog} onClose={onClose} />;
    case "expense": return <ExpenseDialog {...dialog} onClose={onClose} />;
    case "subscription": return <SubscriptionDialog {...dialog} onClose={onClose} />;
    case "budget": return <BudgetDialog onClose={onClose} />;
    default: return null;
  }
}
