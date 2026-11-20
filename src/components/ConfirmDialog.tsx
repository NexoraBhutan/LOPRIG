"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { WarningCircle } from "@phosphor-icons/react";

/**
 * "Are you sure?" pop-up. Escape or a click outside cancels; focus starts on Cancel so a stray
 * Enter never confirms by accident, and Tab stays inside the box.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  icon,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** While the action runs: buttons are disabled and the confirm label reads "…". */
  busy?: boolean;
  icon?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Latest handler and state, so the key listener below is set up once per opening.
  const latest = useRef({ onCancel, busy });
  latest.current = { onCancel, busy };

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !latest.current.busy) return latest.current.onCancel();
      if (e.key !== "Tab" || !boxRef.current) return;
      const buttons = [...boxRef.current.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            onClick={() => !busy && onCancel()}
            className="absolute inset-0 w-full h-full bg-[#0a1424]/60 backdrop-blur-sm border-none cursor-default"
          />
          <motion.div
            ref={boxRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[420px] bg-white rounded-2xl shadow-[0_30px_80px_rgba(10,20,36,0.35)] p-7 text-center"
          >
            <span className="flex justify-center text-red-dark">
              {icon ?? <WarningCircle size={40} weight="bold" />}
            </span>
            <h2 id="confirm-title" className="font-display text-xl font-semibold text-ink-strong mt-4">{title}</h2>
            <div id="confirm-message" className="text-sm text-ink-muted mt-2 leading-relaxed">{message}</div>
            <div className="grid grid-cols-2 gap-3 mt-7">
              <button
                ref={cancelRef}
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="py-3 rounded-full border-2 border-line-strong bg-white text-sm font-bold text-ink-strong cursor-pointer hover:border-ink-strong transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className="py-3 rounded-full border-2 border-red bg-red text-sm font-bold text-white cursor-pointer hover:bg-red-dark hover:border-red-dark transition-colors disabled:opacity-60 disabled:cursor-wait"
              >
                {busy ? "…" : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
