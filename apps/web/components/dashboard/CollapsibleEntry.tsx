"use client";

import {
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";

// useLayoutEffect collapses the section before first paint on phones, but it
// warns during SSR — fall back to useEffect on the server (the section is
// server-rendered open, matching the desktop default).
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const MOBILE_QUERY = "(max-width: 1023.98px)";

export interface CollapsibleEntryProps {
  title: string;
  subtitle?: string;
  /** Icon element rendered inside the header chip (e.g. <ShoppingCart className="size-4" />). */
  icon?: ReactNode;
  /** Tint class for the icon chip, e.g. "app-icon-emerald" (default) or "app-icon-amber". */
  iconClassName?: string;
  /** While true the section stays open regardless of the toggle (e.g. an entry is being edited). */
  forceOpen?: boolean;
  /**
   * Parents bump this counter after a successful submit; on mobile the
   * section then folds away again. Desktop keeps the form open.
   */
  collapseSignal?: number;
  /** "card" = full dashboard card; "compact" = smaller sub-panel (nested forms). */
  variant?: "card" | "compact";
  /** Optional id on the outer section (e.g. for scroll-into-view targets). */
  id?: string;
  className?: string;
  children: ReactNode;
}

export function CollapsibleEntry({
  title,
  subtitle,
  icon,
  iconClassName = "app-icon-emerald",
  forceOpen = false,
  collapseSignal = 0,
  variant = "card",
  id,
  className,
  children,
}: CollapsibleEntryProps) {
  // Server-rendered (and desktop) default is open; on phones the layout
  // effect below collapses it before paint so entry forms don't push the
  // page's data down the screen.
  const [open, setOpen] = useState(true);

  useIsomorphicLayoutEffect(() => {
    if (window.matchMedia(MOBILE_QUERY).matches) {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    if (
      collapseSignal > 0 &&
      window.matchMedia(MOBILE_QUERY).matches
    ) {
      setOpen(false);
    }
  }, [collapseSignal]);

  const expanded = forceOpen || open;
  const compact = variant === "compact";

  return (
    <section
      id={id}
      className={cn(
        compact
          ? "rounded-xl border app-border app-surface p-3"
          : "glass-strong rounded-2xl border app-border p-4 transition-all duration-200 md:p-5",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={expanded}
        className="flex min-h-[52px] w-full items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70"
      >
        {icon && (
          <span
            className={cn(
              "flex shrink-0 items-center justify-center",
              compact ? "size-7 rounded-lg" : "size-9 rounded-xl",
              iconClassName
            )}
          >
            {icon}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block font-semibold app-text",
              compact ? "text-sm" : "text-base"
            )}
          >
            {title}
          </span>
          {subtitle && (
            <span className="block truncate text-xs app-text-faint">
              {subtitle}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-5 shrink-0 app-text-muted transition-transform duration-300",
            expanded && "rotate-180"
          )}
        />
      </button>

      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-in-out",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              compact ? "pt-3" : "pt-4",
              !expanded && "invisible"
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
