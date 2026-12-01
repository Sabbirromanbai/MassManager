import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Landmark } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrLinkMember, isCurrentManagerMember } from "@/lib/currentMember";
import { Lang, t } from "@/lib/lang";
import { COLLECTIONS, OfficeLoan } from "@/lib/models";
import {
  type OfficeLoanSummary,
  type SerializedOfficeLoan,
  getMemberObjectId,
  getOfficeLoanSummary,
  serializeOfficeLoan,
} from "@/lib/officeLoans";
import { OfficeLoansClient } from "./OfficeLoansClient";
import { getCurrentMonth } from "@/lib/manager";

interface OfficeLoansPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function OfficeLoansPage({
  searchParams,
}: OfficeLoansPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    redirect("/sign-in");
  }

  const member = await getOrLinkMember({
    id: session.user.id,
    name: session.user.name,
    email: session.user.email ?? "",
  });

  // The API enforces this too; redirecting here keeps the page fully private.
  if (!member || !isCurrentManagerMember(member)) {
    redirect("/dashboard");
  }

  const cookieStore = await cookies();
  const lang = (cookieStore.get("lang")?.value as Lang) ?? "bn";

  // Month-wise view: only loans whose date falls inside the selected month
  // are shown (same ?month= convention as the Bazar/Advance pages). Loan
  // dates are ISO strings (YYYY-MM-DD), so a string range covers the month.
  const resolvedSearchParams = await searchParams;
  const month = resolvedSearchParams.month ?? getCurrentMonth();

  let loans: SerializedOfficeLoan[] = [];
  let summary: OfficeLoanSummary = {
    loanCount: 0,
    totalLoaned: 0,
    totalRepaid: 0,
    remainingBalance: 0,
  };
  let initialError = "";

  try {
    const db = await getDb();
    const docs = await db
      .collection<OfficeLoan>(COLLECTIONS.officeLoans)
      .find({
        memberId: getMemberObjectId(member),
        date: { $gte: `${month}-01`, $lte: `${month}-31` },
      })
      .sort({ createdAt: -1 })
      .toArray();

    loans = docs.map((doc) => serializeOfficeLoan(doc));
    summary = getOfficeLoanSummary(docs);
  } catch {
    initialError = t(lang, "pages.officeLoans.errorLoad");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        titleKey="pages.officeLoans.title"
        subtitleKey="pages.officeLoans.subtitle"
        month={month}
        currentLang={lang}
        delay={0}
        icon={<Landmark className="size-5" />}
      />
      <OfficeLoansClient
        lang={lang}
        month={month}
        initialLoans={loans}
        initialSummary={summary}
        initialError={initialError}
      />
    </div>
  );
}
