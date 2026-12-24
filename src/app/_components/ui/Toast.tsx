"use client";

import Link from "@/app/_components/ui/Link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Toast = {
  message: string;
  error?: boolean;
  /** One follow-up: a link to the result, or a way to undo. */
  link?: { href: string; label: string };
  undo?: () => void;
};

const ToastContext = createContext<(toast: Toast) => void>(() => {});

/** Show a short message above the tab bar. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((next: Toast) => {
    window.clearTimeout(timer.current);
    setToast(next);
    timer.current = window.setTimeout(() => setToast(null), next.undo || next.error ? 7000 : 4000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const action = "shrink-0 min-h-10 inline-flex items-center rounded-lg px-2 font-semibold underline underline-offset-4";
  return (
    <ToastContext value={show}>
      {children}
      <div
        role={toast?.error ? "alert" : "status"}
        className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--spacing-tabbar)+0.75rem)] z-60 flex justify-center sm:bottom-6"
      >
        {toast && (
          <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl bg-ink py-2 pl-4 pr-2 text-bg shadow-[0_6px_24px_rgb(12_14_34/0.3)]">
            <span className="py-1 pr-1">{toast.message}</span>
            {toast.link && (
              <Link href={toast.link.href} onClick={() => setToast(null)} className={action}>
                {toast.link.label}
              </Link>
            )}
            {toast.undo && (
              <button
                type="button"
                className={action}
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
