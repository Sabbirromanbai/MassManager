"use client";

import { DashboardProvider } from "@/components/dashboard/DashboardContext";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardMobileNav } from "./DashboardMobileNav";
import type { PublicMemberView } from "@/lib/memberView";
import { Lang } from "@/lib/lang";

interface DashboardClientLayoutProps {
  children: React.ReactNode;
  userName: string;
  isManager: boolean;
  allMembers: PublicMemberView[];
  currentMember: PublicMemberView | null;
  lang: Lang;
}

export function DashboardClientLayout({
  children,
  userName,
  isManager,
  allMembers,
  currentMember,
  lang,
}: DashboardClientLayoutProps) {
  return (
    <DashboardProvider
      value={{
        userName,
        isManager,
        allMembers,
        currentMember,
        lang,
      }}
    >
      <div className="flex min-h-dvh">
        <DashboardSidebar />
        <div className="relative flex min-w-0 flex-1 flex-col">
          <DashboardMobileNav />
          <main className="relative z-10 flex-1 overflow-x-clip px-4 pb-24 pt-4 sm:px-6 md:pt-6 lg:px-8 lg:pb-8 lg:pt-8">
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
              <div className="app-main-gradient absolute inset-0 bg-gradient-to-br from-[#160b31] via-[#1d0f42] to-[#2a1154]" />
              <div className="app-blob left-[-6rem] top-[-6rem] bg-fuchsia-600/30" />
              <div className="app-blob right-[-7rem] top-1/3 bg-orange-500/20" />
              <div className="app-blob bottom-[-8rem] left-1/3 bg-violet-600/25" />
              <div className="app-ring right-[-3.5rem] top-16 size-44" aria-hidden="true" />
              <div className="app-ring bottom-24 left-[-2.5rem] size-28" style={{ animationDelay: "-4s" }} aria-hidden="true" />
            </div>
            <div className="relative z-10 mx-auto w-full max-w-[1600px]">{children}</div>
          </main>
        </div>
      </div>
    </DashboardProvider>
  );
}
