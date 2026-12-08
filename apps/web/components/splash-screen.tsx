"use client";

import { useEffect, useState } from "react";

/**
 * Opening splash — design only. Shows once per browser session (first app
 * open), for ~1.8s, then fades out and unmounts. Repeat navigations and
 * later loads in the same session skip it instantly via sessionStorage.
 * Tapping/clicking dismisses it immediately.
 */
export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let shown = false;
    try {
      shown = sessionStorage.getItem("mm-splash-shown") === "1";
    } catch {
      shown = false;
    }
    if (shown) return;

    setVisible(true);
    try {
      sessionStorage.setItem("mm-splash-shown", "1");
    } catch {
      // storage unavailable — splash still plays once for this mount
    }

    const fadeTimer = setTimeout(() => setLeaving(true), 1550);
    const hideTimer = setTimeout(() => setVisible(false), 1950);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="presentation"
      onClick={() => {
        setLeaving(true);
        setTimeout(() => setVisible(false), 250);
      }}
      className={`app-splash-bg fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#2e2066] transition-opacity duration-400 ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* glowing gradient blobs */}
      <div className="app-blob left-[-6rem] top-[-6rem] bg-fuchsia-600/35" aria-hidden="true" />
      <div className="app-blob bottom-[-7rem] right-[-5rem] bg-orange-500/25" aria-hidden="true" />
      <div className="app-blob bottom-1/4 left-1/3 bg-violet-600/30" aria-hidden="true" />

      <div className="splash-logo relative flex size-24 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 shadow-[0_0_44px_rgba(217,70,239,0.55)]">
        <img src="/logo.png" alt="MassManager" className="size-16 rounded-2xl" />
      </div>

      <p className="splash-rise mt-7 bg-gradient-to-r from-white via-fuchsia-200 to-orange-200 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent" style={{ animationDelay: "150ms" }}>
        MassManager
      </p>
      <p className="splash-rise mt-2 text-sm font-medium text-violet-200/90" style={{ animationDelay: "350ms" }}>
        Developed by Sabbir Roman
      </p>

      <div className="splash-rise mt-9 h-1.5 w-44 overflow-hidden rounded-full bg-white/12" style={{ animationDelay: "450ms" }} aria-hidden="true">
        <div className="splash-bar h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400" />
      </div>
    </div>
  );
}
