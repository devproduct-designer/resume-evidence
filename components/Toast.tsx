import { useEffect, useRef, useState } from "react";

/*
  A small message in the bottom-right corner (style of JPG 8b: white card,
  green line on the left). Used for "Line added · Undo" and "Moved to Needs your input…".

  - role="status": screen readers read the message out, without moving focus.
  - It hides itself after `duration` ms. While the mouse is on it or keyboard
    focus is inside it (on Undo), the timer waits, so nobody loses the button.
  - `id` changes for every new toast, so the same text twice still restarts the timer.
*/
export type ToastData = {
  id: number;
  message: string;
  action?: { label: string; onClick: () => void };
};

type ToastProps = {
  toast: ToastData | null;
  onClose: () => void;
  duration?: number;
  className?: string; // position changes on mobile (above the sticky bar)
};

export default function Toast({ toast, onClose, duration = 8000, className = "bottom-6 right-6" }: ToastProps) {
  const [paused, setPaused] = useState(false);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!toast || paused) return;
    const timer = setTimeout(() => closeRef.current(), duration);
    return () => clearTimeout(timer);
  }, [toast, paused, duration]);

  return (
    <div role="status" className={`fixed z-30 max-w-[calc(100vw-32px)] ${className}`}>
      {toast && (
        <div
          key={toast.id}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="flex items-center gap-4 rounded-xl border border-default border-l-4 border-l-shown bg-surface px-4 py-3 text-sm text-primary shadow-md"
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                // Close first: the action may show a new toast ("Line removed."), which must stay.
                const action = toast.action!;
                onClose();
                action.onClick();
              }}
              className="shrink-0 rounded-sm font-medium underline underline-offset-2"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
