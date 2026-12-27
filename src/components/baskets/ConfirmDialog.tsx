"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

// A styled confirm step in place of the browser's confirm(): a modal <dialog>, so focus stays
// inside it, Escape closes it and screen readers announce it, with the page's own look. A tap on
// the dimmed backdrop cancels too.
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  danger = false,
  busy = false,
  notice = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** A destructive action (delete): the confirm button is red. */
  danger?: boolean;
  /** The action is running: both buttons wait. */
  busy?: boolean;
  /** A note to acknowledge, not a choice: one button (the confirm label), no Cancel. */
  notice?: boolean;
  /** Runs inside the tap, so it may copy to the clipboard (Safari refuses a copy after a wait). */
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Escape fires "cancel": the parent closes it, so its state and the dialog agree.
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-sm border border-line bg-bg p-0 text-ink backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 id={titleId} className="font-display text-xl font-semibold tracking-tight text-ink">
          {title}
        </h2>
        <div className="text-sm leading-relaxed text-ink-soft">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {!notice && (
          <button
            type="button"
            // A delete starts on Cancel, so a stray Enter doesn't delete.
            autoFocus={danger}
            onClick={onCancel}
            disabled={busy}
            className="btn"
          >
            Cancel
          </button>
          )}
          <button
            type="button"
            autoFocus={!danger}
            onClick={onConfirm}
            disabled={busy}
            className={
              // A delete keeps its red, so it never reads as the safe choice.
              danger ? "btn border-danger bg-danger font-semibold text-bg hover:bg-danger hover:opacity-90" : "btn btn-solid"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
