import { useEffect, useRef, type FormEvent, type ReactNode } from "react";

type Props = {
  title: string;
  /** 폼 위에 놓이는 것 */
  before?: ReactNode;
  children: ReactNode;
  onSubmit: (form: FormData) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** 입력 창의 틀. 브라우저의 <dialog>를 써서 Esc로 닫기와 초점 가두기가 기본으로 된다. */
export function Dialog({ title, before, children, onSubmit, onDelete, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog?.close();
  }, []);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit(new FormData(e.currentTarget));
  }

  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id="dialog-title">{title}</h2>
      {before}
      <form onSubmit={handleSubmit}>
        {children}
        <div className="row full">
          <button className="pri">저장</button>
          <button type="button" className="sec" onClick={onClose}>취소</button>
          {onDelete && <button type="button" className="txt push" onClick={onDelete}>삭제</button>}
        </div>
      </form>
    </dialog>
  );
}
