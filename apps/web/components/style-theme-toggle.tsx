"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";

export type StyleTheme = "theme1" | "theme2";

const STORAGE_KEY = "mm-style-theme";

export const STYLE_THEME_EVENT = "mm-style-theme-change";

/**
 * Apply a style theme everywhere it matters: the data-style-theme attribute
 * on <html> (what the CSS keys off), localStorage (restored pre-paint by the
 * root layout init script), and a window event so every mounted switcher
 * (navbar button, sidebar button, drawer toggle) stays in sync.
 */
export function applyStyleTheme(next: StyleTheme) {
  if (next === "theme2") {
    document.documentElement.dataset.styleTheme = "theme2";
  } else {
    delete document.documentElement.dataset.styleTheme;
  }
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore — attribute above already applied the theme
  }
  window.dispatchEvent(new CustomEvent<StyleTheme>(STYLE_THEME_EVENT, { detail: next }));
}

export function readStyleTheme(): StyleTheme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "theme2" || saved === "theme1") return saved;
  } catch {
    // storage unavailable — fall through to the attribute
  }
  return document.documentElement.dataset.styleTheme === "theme2" ? "theme2" : "theme1";
}

/**
 * Style theme switcher — design only.
 * Theme 1: deep-purple dark glass (default). Theme 2: bright violet/blue
 * glass with orange/yellow accents. Persisted in localStorage and applied
 * as data-style-theme on <html>; the pre-paint init script in the root
 * layout restores it before first render so there is no flash.
 */
export function StyleThemeToggle() {
  const [styleTheme, setStyleTheme] = useState<StyleTheme>("theme1");

  useEffect(() => {
    setStyleTheme(readStyleTheme());
    const onChange = (event: Event) => {
      setStyleTheme((event as CustomEvent<StyleTheme>).detail);
    };
    window.addEventListener(STYLE_THEME_EVENT, onChange);
    return () => window.removeEventListener(STYLE_THEME_EVENT, onChange);
  }, []);

  function apply(next: StyleTheme) {
    setStyleTheme(next);
    applyStyleTheme(next);
  }

  const options: { value: StyleTheme; label: string }[] = [
    { value: "theme1", label: "Theme 1" },
    { value: "theme2", label: "Theme 2" },
  ];

  return (
    <div
      className="glass-subtle inline-flex items-center gap-1 rounded-full p-1"
      role="group"
      aria-label="Style theme"
    >
      {options.map((option) => {
        const active = styleTheme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => apply(option.value)}
            aria-pressed={active}
            className={cn(
              "rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70",
              active
                ? "bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 text-white shadow-[0_4px_14px_rgba(217,70,239,0.4)]"
                : "app-text-muted hover:app-surface-strong hover:app-text"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
