"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";

import { Check, Info, Triangle, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  toast: (options: Omit<Toast, "id">) => string;
  dismiss: (id?: string) => void;
}

const TOAST_LIMIT = 6;
const DEDUPE_WINDOW_MS = 2000;
const DEFAULT_DURATION_MS = 5000;

const VARIANT_ICON: Record<ToastVariant, React.ReactElement> = {
  success: <Check className="size-4" />,
  error: <X className="size-4" />,
  warning: <Triangle className="size-4" />,
  info: <Info className="size-4" />,
};

// The card itself is a fully opaque surface (bg-card + app-text in the Toast
// component); the variant is carried only by a solid 1px border here and a
// solid icon chip below, so the text stays readable over any page content.
const VARIANT_CLASSES: Record<ToastVariant, string> = {
  success: "border-emerald-600",
  error: "border-red-600",
  warning: "border-amber-500",
  info: "border-emerald-600",
};

const VARIANT_CHIP_CLASSES: Record<ToastVariant, string> = {
  success: "bg-emerald-600 text-white",
  error: "bg-red-600 text-white",
  warning: "bg-amber-500 text-white",
  info: "bg-emerald-600 text-white",
};

function generateId(): string {
  return Math.random().toString(36).slice(2, 11);
}

const FLASH_TOAST_KEY = "massmanager:flash-toast";

/**
 * Queue a toast to be shown after a full page reload. Some flows end with
 * `window.location.reload()`, which wipes the in-memory toast state, so a
 * plain `toast()` call just before the reload would never be seen. This
 * stores the toast options in sessionStorage instead; ToastProvider reads
 * and clears the entry on mount and shows it through the normal pipeline.
 */
export function flashToast(options: Omit<Toast, "id">): void {
  try {
    window.sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify(options));
  } catch {
    // Storage can be unavailable (private mode, quotas); the toast is a
    // nicety, so failing to queue it must never break the caller's flow.
  }
}

function parseFlashToast(raw: string): Omit<Toast, "id"> | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const candidate = data as {
      title?: unknown;
      description?: unknown;
      variant?: unknown;
      duration?: unknown;
    };
    if (typeof candidate.title !== "string" || candidate.title.length === 0) {
      return null;
    }
    const variants: ToastVariant[] = ["success", "error", "warning", "info"];
    if (
      typeof candidate.variant !== "string" ||
      !variants.includes(candidate.variant as ToastVariant)
    ) {
      return null;
    }
    if (
      candidate.description !== undefined &&
      typeof candidate.description !== "string"
    ) {
      return null;
    }
    if (
      candidate.duration !== undefined &&
      (typeof candidate.duration !== "number" || candidate.duration <= 0)
    ) {
      return null;
    }
    return {
      title: candidate.title,
      description: candidate.description as string | undefined,
      variant: candidate.variant as ToastVariant,
      duration: candidate.duration as number | undefined,
    };
  } catch {
    return null;
  }
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const lastDedupe = useRef<{ key: string; time: number } | null>(null);

  const dismiss = React.useCallback((id?: string) => {
    setToasts((previous) =>
      id ? previous.filter((toast) => toast.id !== id) : []
    );
  }, []);

  const toast = React.useCallback(
    (options: Omit<Toast, "id">) => {
      const key = `${options.variant}:${options.title}`;
      const now = Date.now();

      // Suppress duplicate/noisy toasts of the same type and title within the
      // dedupe window (for example, rapid repeated submits).
      if (
        lastDedupe.current &&
        lastDedupe.current.key === key &&
        now - lastDedupe.current.time < DEDUPE_WINDOW_MS
      ) {
        return "";
      }
      lastDedupe.current = { key, time: now };

      const id = generateId();
      const toastEntry: Toast = {
        ...options,
        id,
        duration: options.duration ?? DEFAULT_DURATION_MS,
      };
      setToasts((previous) => [toastEntry, ...previous].slice(0, TOAST_LIMIT));
      return id;
    },
    []
  );

  const value = useMemo(
    () => ({ toasts, toast, dismiss }),
    [toasts, toast, dismiss]
  );

  // Show a toast queued by flashToast() before a full page reload. Runs
  // once per mount: the entry is removed before it is shown, so a remount
  // or a Strict Mode double-effect can never display it twice.
  const flashConsumed = useRef(false);
  useEffect(() => {
    if (flashConsumed.current) return;
    flashConsumed.current = true;
    try {
      const raw = window.sessionStorage.getItem(FLASH_TOAST_KEY);
      if (!raw) return;
      window.sessionStorage.removeItem(FLASH_TOAST_KEY);
      const queued = parseFlashToast(raw);
      if (queued) toast(queued);
    } catch {
      // Ignore storage failures; see flashToast.
    }
  }, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id?: string) => void;
}

function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  const [mounted, setMounted] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    setMounted(true);
    const update = () => setMobile(window.innerWidth < 768);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!mounted || toasts.length === 0) {
    return null;
  }

  // Desktop (top-right) and mobile (top-center): the newest toast appears
  // at the top edge on both. The mobile container is width-capped and
  // centred, with a safe-area-aware top offset.
  const containerClass = cn(
    "fixed z-[60] pointer-events-none",
    mobile
      ? "top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 w-[min(24rem,calc(100vw-1.5rem))] -translate-x-1/2 flex flex-col items-stretch gap-2"
      : "top-4 right-4 flex flex-col items-end gap-2 p-4"
  );

  return (
    <div className={containerClass} role="region" aria-label="Notifications">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

interface ToastProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

function Toast({ toast, onDismiss }: ToastProps) {
  const [entering, setEntering] = useState(false);
  const variantClass = VARIANT_CLASSES[toast.variant];
  const chipClass = VARIANT_CHIP_CLASSES[toast.variant];
  const icon = VARIANT_ICON[toast.variant];

  useEffect(() => {
    setEntering(true);
  }, []);

  // Each toast owns its timer so a newly added toast cannot restart the
  // countdown of the ones already on screen.
  useEffect(() => {
    if (!toast.duration || toast.duration <= 0) return;
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onDismiss]);

  const classes = cn(
    "pointer-events-auto flex items-center gap-3 rounded-xl border bg-card p-3 text-sm app-text shadow-2xl",
    "transition-all duration-300",
    variantClass,
    entering ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
  );

  return (
    <div
      className={classes}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg",
          chipClass
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">
            {toast.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 p-1 text-current/70 transition-colors hover:text-current rounded-lg"
        aria-label="Dismiss toast"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
