import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getOrLinkMember, isCurrentManagerMember } from "@/lib/currentMember";
import { getAllMembers } from "@/lib/stats";
import { toPublicMember } from "@/lib/memberView";
import { DashboardClientLayout } from "./DashboardClientLayout";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { Lang } from "@/lib/lang";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/sign-in");
  }

  const cookieStore = await cookies();
  const lang = (cookieStore.get("lang")?.value as Lang) ?? "bn";

  const user = session.user;
  const member = await getOrLinkMember({
    id: user.id,
    name: user.name,
    email: user.email ?? "",
  });

  const allMembers = await getAllMembers();

  const serializedMember = member ? toPublicMember(member) : null;
  const serializedAllMembers = allMembers.map(toPublicMember);

  const isManager = member ? isCurrentManagerMember(member) : false;

  return (
    <DashboardClientLayout
      userName={user.name}
      isManager={isManager}
      allMembers={serializedAllMembers}
      currentMember={serializedMember}
      lang={lang}
    >
      {/* On mobile the MonthPicker lives in the sticky app bar
          (DashboardMobileNav); on desktop it sits above the page content. */}
      <div className="mb-4 hidden justify-end lg:flex">
        <Suspense fallback={<div className="h-11" aria-hidden="true" />}>
          <MonthPicker />
        </Suspense>
      </div>
      {children}
    </DashboardClientLayout>
  );
}