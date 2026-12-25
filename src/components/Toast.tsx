import { useEffect } from "react";

export type ToastState = { id: number; message: string; undo?: () => void };

export function Toast({ toast, onClose }: { toast: ToastState | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  return (
    <div className={toast ? "toast on" : "toast"} role="status">
      {toast && <span>{toast.message}</span>}
      {toast?.undo && (
        <button onClick={() => { toast.undo?.(); onClose(); }}>되돌리기</button>
      )}
    </div>
  );
}
