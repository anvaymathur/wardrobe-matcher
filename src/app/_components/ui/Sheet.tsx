"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";
import { button } from "./styles";

/** A dialog that slides up from the bottom on phones and sits in the middle on
 * larger screens. The native element handles focus, Escape and the backdrop. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="sheet mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-lg overflow-hidden rounded-t-3xl bg-surface text-ink sm:my-auto sm:rounded-3xl"
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-3 pb-2 pl-5 pr-3 pt-3">
            <h2 className="min-w-0 truncate font-display text-lg font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-xl text-muted hover:bg-raised">
              <CloseIcon />
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
          {footer && <div className="border-t border-line px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** Ask before something that can't be undone. */
export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel,
  keepLabel = "Keep it",
  pendingLabel = "Deleting…",
  pending = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  keepLabel?: string;
  pendingLabel?: string;
  pending?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-[0.9375rem] text-muted">{children}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className={button("soft")}>
          {keepLabel}
        </button>
        <button type="button" onClick={onConfirm} disabled={pending} className={`${button("soft")} !bg-danger !text-surface`}>
          {pending ? pendingLabel : confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}
