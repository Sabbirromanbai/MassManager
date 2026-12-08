"use client";

import { Suspense, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { cn } from "cn";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { HeaderActions } from "@/components/header-actions";
import { StyleThemeToggle } from "@/components/style-theme-toggle";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { t } from "@/lib/lang";
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingCart,
  Wallet,
  Calendar,
  Users,
  Menu,
  X,
  BadgeCheck,
  User,
  Landmark,
  MoreHorizontal,
} from "lucide-react";

interface NavItem {
  href: string;
  labelKey: string;
  icon: React.ReactNode;
  managerOnly?: boolean;
}

function getNavItems(lang: "bn" | "en") {
  return {
    overview: [
      { href: "/dashboard", labelKey: "nav.dashboard", icon: <LayoutDashboard className="size-5" /> },
    ],
    dailyWork: [
      { href: "/dashboard/meal-board", labelKey: "nav.mealBoard", icon: <UtensilsCrossed className="size-5" /> },
      { href: "/dashboard/bazar", labelKey: "nav.dailyBazar", icon: <ShoppingCart className="size-5" /> },
    ],
    money: [
      { href: "/dashboard/advance", labelKey: "nav.advance", icon: <Wallet className="size-5" />, managerOnly: true },
      { href: "/dashboard/office-loans", labelKey: "nav.officeLoan", icon: <Landmark className="size-5" />, managerOnly: true },
      { href: "/dashboard/monthly", labelKey: "nav.monthlyHisab", icon: <Calendar className="size-5" />, managerOnly: true },
      { href: "/dashboard/member-report", labelKey: "nav.memberReport", icon: <User className="size-5" /> },
    ],
    people: [
      { href: "/dashboard/members", labelKey: "nav.members", icon: <Users className="size-5" /> },
    ],
    sectionTitles: {
      overview: t(lang, "nav.overview"),
      dailyWork: t(lang, "nav.dailyWork"),
      money: t(lang, "nav.money"),
      people: t(lang, "nav.people"),
    },
  };
}

export function DashboardMobileNav() {
  const { userName, isManager, lang } = useDashboard();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const monthParam = searchParams.get("month");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const nav = getNavItems(lang);
  const filteredMoney = nav.money.filter((item) => !item.managerOnly || isManager);

  // Bottom tab bar: the everyday destinations plus "More" (opens the
  // drawer). Monthly keeps its existing managerOnly nav restriction, so
  // non-manager members see Dashboard / Meal Board / Bazar / More.
  const tabs: (NavItem & { colorClass: string })[] = [
    { href: "/dashboard", labelKey: "nav.dashboard", icon: <LayoutDashboard className="size-6" />, colorClass: "text-violet-300" },
    { href: "/dashboard/meal-board", labelKey: "nav.mealBoard", icon: <UtensilsCrossed className="size-6" />, colorClass: "text-pink-300" },
    { href: "/dashboard/bazar", labelKey: "nav.dailyBazar", icon: <ShoppingCart className="size-6" />, colorClass: "text-orange-300" },
    ...(isManager
      ? [{ href: "/dashboard/monthly", labelKey: "nav.monthlyHisab", icon: <Calendar className="size-6" />, colorClass: "text-amber-300" }]
      : []),
  ];
  const moreActive = !tabs.some((tab) => pathname === tab.href);

  // Close the drawer on navigation.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Lock background scroll and support Escape while the drawer is open.
  useEffect(() => {
    if (!sidebarOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  function renderTab(item: NavItem & { colorClass?: string }) {
    const active = pathname === item.href;
    const href = monthParam ? `${item.href}?month=${monthParam}` : item.href;
    return (
      <Link
        key={item.href}
        href={href}
        className={cn(
          "nav-item-btn group",
          active ? "text-pink-300" : cn(item.colorClass ?? "text-violet-100/65", "hover:text-white")
        )}
        aria-current={active ? "page" : undefined}
        aria-label={t(lang, item.labelKey)}
      >
        <span
          className={cn(
            "flex items-center justify-center rounded-full px-3 py-1 transition-all duration-200 group-active:scale-95",
            active && "nav-active-pill text-white"
          )}
        >
          {item.icon}
        </span>
        <span className="w-full truncate pb-0.5 text-center text-[11px] font-medium leading-snug">
          {t(lang, item.labelKey)}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "absolute bottom-1 h-1 w-5 rounded-full bg-gradient-to-r from-fuchsia-400 to-orange-400 opacity-0",
            active && "nav-active-dot opacity-100"
          )}
        />
      </Link>
    );
  }

  const linkBase =
    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200";

  return (
    <>
      {/* Sticky Mobile App Bar */}
      <header className="app-mobile-header dark sticky top-0 z-30 border-b border-violet-500/20 bg-[#2e2066]/90 backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center gap-1.5 px-2.5">
          {/* Left zone: Hamburger (opens the same drawer as the More tab) */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex-none rounded-lg p-1.5 text-violet-100 transition-colors hover:app-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70"
            aria-label="Open menu"
            aria-expanded={sidebarOpen}
            aria-controls="dashboard-mobile-drawer"
          >
            <Menu className="size-6" />
          </button>

          {/* Middle zone: Logo + Title */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 shadow-[0_0_12px_rgba(217,70,239,0.3)]">
              <img src="/logo.png" alt="Mess Manager" className="size-5 rounded-md" />
            </div>
            <span className="whitespace-nowrap bg-gradient-to-r from-white to-violet-200 bg-clip-text text-[15px] font-bold text-transparent sm:text-lg">
              Mess Manager
            </span>
          </div>

          {/* Right zone: Notifications + Theme + Language + Sign Out */}
          <div className="flex flex-none items-center gap-1">
            <NotificationBell lang={lang} variant="mobile" />
            <HeaderActions currentLang={lang} variant="header" showSignOut={true} />
          </div>
        </div>

        {/* Month row: the single MonthPicker, kept in the app bar on mobile
            (the layout renders it above the content on desktop instead). */}
        <div className="flex justify-center px-3 pb-2.5">
          <Suspense fallback={<div className="h-11" aria-hidden="true" />}>
            <MonthPicker />
          </Suspense>
        </div>
      </header>

      {/* Left Drawer (the "More" menu) */}
      {sidebarOpen && createPortal(
        <div className="dark fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="dashboard-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col border-r border-violet-500/20 bg-gradient-to-b from-[#2e2066]/98 to-[#241457]/98 shadow-[4px_0_32px_rgba(0,0,0,0.4)] backdrop-blur-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-violet-500/20 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 shadow-[0_0_16px_rgba(217,70,239,0.35)]">
                  <img src="/logo.png" alt="Mess Manager" className="size-7 rounded-lg" />
                </div>
                <span className="text-lg font-bold bg-gradient-to-r from-white to-violet-200 bg-clip-text text-transparent">
                  Mess Manager
                </span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 text-violet-100 transition-colors hover:app-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70"
                aria-label="Close menu"
              >
                <X className="size-6" />
              </button>
            </div>
            <nav className="flex-1 space-y-4 overflow-y-auto p-3">
              <MobileNavSection title={nav.sectionTitles.overview} items={nav.overview} pathname={pathname} monthParam={monthParam} onClose={() => setSidebarOpen(false)} lang={lang} linkBase={linkBase} />
              <MobileNavSection title={nav.sectionTitles.dailyWork} items={nav.dailyWork} pathname={pathname} monthParam={monthParam} onClose={() => setSidebarOpen(false)} lang={lang} linkBase={linkBase} />
              {filteredMoney.length > 0 && (
                <MobileNavSection title={nav.sectionTitles.money} items={filteredMoney} pathname={pathname} monthParam={monthParam} onClose={() => setSidebarOpen(false)} lang={lang} linkBase={linkBase} />
              )}
              <MobileNavSection title={nav.sectionTitles.people} items={nav.people} pathname={pathname} monthParam={monthParam} onClose={() => setSidebarOpen(false)} lang={lang} linkBase={linkBase} />
            </nav>
            <div className="border-t border-violet-500/20 px-3 py-3">
              <div className="mb-2.5 flex justify-center">
                <StyleThemeToggle />
              </div>
              <div className="flex justify-center py-1.5">
                <HeaderActions currentLang={lang} variant="sidebar" showSignOut={true} orientation="horizontal" />
              </div>
              <div className="mb-3 space-y-2">
                <div className="rounded-lg border app-border app-surface p-2 backdrop-blur-sm">
                  <div className="mb-0.5 flex items-center justify-between text-xs">
                    <span className="text-violet-200">{t(lang, "summary.totalBazar")}</span>
                    <span className="font-medium app-text">৳0</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-violet-200">{t(lang, "summary.cashInHand")}</span>
                    <span className="font-medium app-text">৳0</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-lg border app-border app-surface p-2 backdrop-blur-sm transition-colors hover:app-surface-strong">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 shadow-[0_0_10px_rgba(217,70,239,0.3)]">
                    <User className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium app-text">{userName}</p>
                    <p className="text-xs text-fuchsia-300">
                      {isManager ? (
                        <span className="flex items-center gap-1">
                          <BadgeCheck className="size-2.5" />
                          {t(lang, "badges.manager")}
                        </span>
                      ) : (
                        t(lang, "badges.member")
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>,
        document.body
      )}

      {/* Bottom Tab Bar — deep-purple glass bar (reference design):
          destinations and behaviour unchanged; the "More" action sits in a
          raised, animated gradient hexagon in the centre, like the
          reference app's centre logo button. */}
      <nav className="mobile-nav-bar" aria-label="Primary">
        <div className="flex w-full min-w-0 items-end px-1 pb-1">
          {tabs.slice(0, 2).map((item) => renderTab(item))}
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="nav-centre-btn -mt-7 flex size-14 shrink-0 items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300"
              aria-label={t(lang, "nav.more")}
              aria-expanded={sidebarOpen}
              aria-controls="dashboard-mobile-drawer"
            >
              <MoreHorizontal className="size-7" />
            </button>
            <span
              className={cn(
                "mt-1 w-full truncate text-center text-[11px] font-semibold leading-tight",
                moreActive ? "text-pink-300" : "text-violet-100/70"
              )}
            >
              {t(lang, "nav.more")}
            </span>
          </div>
          {tabs.slice(2).map((item) => renderTab(item))}
        </div>
      </nav>
    </>
  );
}

interface MobileNavSectionProps {
  title: string;
  items: NavItem[];
  pathname: string;
  monthParam: string | null;
  onClose: () => void;
  lang: "bn" | "en";
  linkBase: string;
}

function MobileNavSection({ title, items, pathname, monthParam, onClose, lang, linkBase }: MobileNavSectionProps) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] app-text-emerald opacity-70">
        {title}
      </h3>
      <ul className="space-y-1">
        {items.map((item) => {
          const active = pathname === item.href;
          const href = monthParam ? `${item.href}?month=${monthParam}` : item.href;
          return (
            <li key={item.href}>
              <Link
                href={href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  linkBase,
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70",
                  active
                    ? "bg-violet-500/15 app-text shadow-[inset_0_0_0_1px_rgba(217,70,239,0.25)]"
                    : "text-violet-200 hover:app-surface-strong hover:app-text"
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-fuchsia-400 shadow-[0_0_10px_rgba(240,171,252,0.7)]" />
                )}
                <span className={cn("transition-transform duration-200", active ? "app-text-emerald" : "text-violet-200")}>
                  {item.icon}
                </span>
                <span className="truncate">{t(lang, item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
