"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { Button } from "@workspace/ui/components/button";
import { flashToast, useToast } from "@workspace/ui/components/toast";
import { Lang, t } from "@/lib/lang";
import { CollapsibleEntry } from "@/components/dashboard/CollapsibleEntry";
import type { PublicMemberView } from "@/lib/memberView";
import {
  isMealOffApproved,
  isMealOffVisible,
  type MealOffRequestView,
} from "@/lib/mealOffRequests";
import {
  EGG_PRICE_PER_PIECE,
  GUEST_RATE_PER_MEAL,
  getWeekdayKey,
  isFriday,
} from "@/lib/mealBoard";
import {
  Plus,
  Minus,
  Clock,
  UtensilsCrossed,
  Egg,
  Users,
  Check,
  X,
  ShieldCheck,
  Wallet,
  Trash2,
} from "lucide-react";

export interface GuestEntry {
  date: number;
  meals: number;
  ratePerMeal: number;
}

export interface GuestPaymentEntry {
  id: string;
  date: number;
  amount: number;
}

type MealCount = 1 | 2;
const MEAL_COUNTS: readonly MealCount[] = [1, 2];

interface MealBoardClientProps {
  lang: Lang;
  month: string;
  isManager: boolean;
  currentMember: PublicMemberView;
  regularMembers: PublicMemberView[];
  eggOnlyMembers: PublicMemberView[];
  guestMembers: PublicMemberView[];
  mealsMap: Map<string, number>;
  eggMap: Map<string, number>;
  mealOffRequests: MealOffRequestView[];
  guestEntries: GuestEntry[];
  guestPayments: GuestPaymentEntry[];
  days: number[];
  canRequestMealOff: boolean;
  today: number;
  currentUserMealOff: MealOffRequestView | undefined;
  dhakaTime: Date;
}

const cardClass = "glass-strong rounded-2xl border app-border p-4 md:p-5 transition-all duration-200";
const labelClass =
  "mb-1.5 block text-xs font-medium uppercase tracking-wide app-text-faint";
const fieldClass =
  "glass min-h-12 w-full min-w-0 rounded-xl px-3 py-2.5 text-sm app-text outline-none transition-colors [color-scheme:light] focus:border-violet-500/40 focus:ring-2 focus:ring-violet-500/60 disabled:cursor-not-allowed disabled:opacity-60 dark:[color-scheme:dark]";
const iconWrapBase =
  "flex size-9 shrink-0 items-center justify-center rounded-lg";

async function readServerError(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (typeof data === "object" && data !== null && "error" in data) {
      const message = (data as { error?: unknown }).error;
      if (typeof message === "string" && message.length > 0) {
        return message;
      }
    }
  } catch {
    // Fall back to the translated message below.
  }
  return fallback;
}

function formatRequestTime(value: string | null, lang: Lang): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(parsed);
}

function mealOffStatusClass(status: MealOffRequestView["status"]): string {
  if (status === "approved") return "app-icon-emerald";
  if (status === "rejected") return "app-tint-danger app-text-danger";
  return "app-tint-warning app-text-warning";
}

export function MealBoardClient({
  lang,
  month,
  isManager,
  currentMember,
  regularMembers,
  eggOnlyMembers,
  guestMembers,
  mealsMap,
  eggMap,
  mealOffRequests,
  guestEntries,
  guestPayments,
  days,
  canRequestMealOff,
  today,
  currentUserMealOff,
}: MealBoardClientProps) {
  const initialDay = days.includes(today) ? today : days[0] ?? 1;
  const router = useRouter();
  const { toast } = useToast();

  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [removeMemberId, setRemoveMemberId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(String(initialDay));
  const [mealCount, setMealCount] = useState<MealCount>(2);
  const [isAdding, setIsAdding] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [mealResult, setMealResult] = useState<string>("");

  const [eggDate, setEggDate] = useState<string>(String(initialDay));
  const [eggPieces, setEggPieces] = useState<string>("1");
  const [isAddingEgg, setIsAddingEgg] = useState(false);
  const [isRemovingEgg, setIsRemovingEgg] = useState(false);

  const [guestDate, setGuestDate] = useState<string>(String(initialDay));
  const [guestMealCount, setGuestMealCount] = useState<string>("1");
  const [isAddingGuest, setIsAddingGuest] = useState(false);
  const [isRemovingGuest, setIsRemovingGuest] = useState(false);

  const [guestPaymentDate, setGuestPaymentDate] = useState<string>(
    String(initialDay)
  );
  const [guestPaymentAmount, setGuestPaymentAmount] = useState<string>("");
  const [isAddingGuestPayment, setIsAddingGuestPayment] = useState(false);
  const [guestPaymentError, setGuestPaymentError] = useState<string>("");
  const [deletingGuestPaymentId, setDeletingGuestPaymentId] = useState<
    string | null
  >(null);
  const [guestPaymentDeleteError, setGuestPaymentDeleteError] =
    useState<string>("");

  // Synchronous in-flight guards for the guest submits: the disabled
  // button alone is not enough, because a rapid double tap can fire the
  // handler twice before React re-renders, and the finally block
  // re-enables the button during the post-success reload window.
  const guestSubmitRef = useRef(false);
  const guestPaymentSubmitRef = useRef(false);

  const [requestingMealOff, setRequestingMealOff] = useState(false);
  const [error, setError] = useState<string>("");
  const [eggError, setEggError] = useState<string>("");
  const [guestError, setGuestError] = useState<string>("");

  const [mealOffRequestItems, setMealOffRequestItems] =
    useState<MealOffRequestView[]>(mealOffRequests);
  const [mealOffFilter, setMealOffFilter] = useState<"pending" | "all">(
    "pending"
  );
  const [decidingRequestId, setDecidingRequestId] = useState<string | null>(
    null
  );
  const [mealOffError, setMealOffError] = useState<string>("");
  const [mealOffNotice, setMealOffNotice] = useState<string>("");

  // The meal/egg/guest grids render straight from props, but the meal-off
  // list and the date fields are state initialized from props on mount —
  // re-sync them when the month changes via client navigation so they
  // never show the previous month's requests or an out-of-range day.
  useEffect(() => {
    setMealOffRequestItems(mealOffRequests);
    setSelectedDate(String(initialDay));
    setEggDate(String(initialDay));
    setGuestDate(String(initialDay));
    setGuestPaymentDate(String(initialDay));
  }, [month, mealOffRequests, initialDay]);

  const sortedRegularMembers = [...regularMembers].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const allMembersSelected =
    sortedRegularMembers.length > 0 &&
    selectedMemberIds.length === sortedRegularMembers.length;
  const sortedEggMembers = [...eggOnlyMembers].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const sortedGuestMembers = [...guestMembers].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const eggMember = sortedEggMembers[0];
  const guestMember = sortedGuestMembers[0];

  const mealOffMap = useMemo(() => {
    const map = new Map<string, MealOffRequestView>();
    mealOffRequestItems.forEach((request) => {
      map.set(`${request.memberId}-${request.date}`, request);
    });
    return map;
  }, [mealOffRequestItems]);

  const pendingMealOffCount = mealOffRequestItems.filter(
    (request) => request.status === "pending"
  ).length;

  const visibleMealOffRequests = useMemo(() => {
    const sorted = [...mealOffRequestItems].sort((a, b) => {
      if (a.status === "pending" && b.status !== "pending") return -1;
      if (a.status !== "pending" && b.status === "pending") return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return mealOffFilter === "pending"
      ? sorted.filter((request) => request.status === "pending")
      : sorted;
  }, [mealOffFilter, mealOffRequestItems]);

  const weekdayShort = (day: number): string => {
    const key = getWeekdayKey(day, month);
    return key ? t(lang, `weekdays.${key}`) : "";
  };

  const weekdayLong = (day: number): string => {
    const key = getWeekdayKey(day, month);
    return key ? t(lang, `weekdaysLong.${key}`) : "";
  };

  const dateOptionLabel = (day: number): string => {
    const weekday = weekdayLong(day);
    return weekday ? `${day} — ${weekday}` : String(day);
  };

  const guestTotalMeals = guestEntries.reduce((sum, entry) => sum + entry.meals, 0);
  const guestTotalAmount = guestEntries.reduce(
    (sum, entry) => sum + entry.meals * entry.ratePerMeal,
    0
  );
  const guestPaidTotal = guestPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );
  const guestDueAmount = guestTotalAmount - guestPaidTotal;

  function toggleMemberSelection(memberId: string) {
    setSelectedMemberIds((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId]
    );
  }

  function selectAllMembers() {
    setSelectedMemberIds(
      sortedRegularMembers.map((member) => member._id!.toString())
    );
  }

  async function handleAddMeal() {
    const date = Number.parseInt(selectedDate, 10);
    if (selectedMemberIds.length === 0 || !Number.isInteger(date)) {
      setError(t(lang, "pages.mealBoard.errorSelectMember"));
      setMealResult("");
      return;
    }

    setIsAdding(true);
    setError("");
    setMealResult("");

    try {
      const response = await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberIds: selectedMemberIds,
          month,
          date,
          count: mealCount,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorNotManager")
          )
        );
      }

      const data: unknown = await response.json();
      const payload =
        typeof data === "object" && data !== null
          ? (data as { added?: unknown; skipped?: unknown })
          : null;
      const added = typeof payload?.added === "number" ? payload.added : 0;
      const skipped = typeof payload?.skipped === "number" ? payload.skipped : 0;

      const resultText = t(lang, "pages.mealBoard.mealAddResult")
        .replace("{added}", String(added))
        .replace("{skipped}", String(skipped));
      setMealResult(resultText);
      toast({ title: resultText, variant: "success" });
      // Re-fetch the server component so every new cell appears immediately.
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : t(lang, "pages.mealBoard.errorNotManager")
      );
    } finally {
      setIsAdding(false);
    }
  }

  async function handleRemoveMeal() {
    const date = Number.parseInt(selectedDate, 10);
    if (!removeMemberId || !Number.isInteger(date)) {
      setError(t(lang, "pages.mealBoard.errorSelectMember"));
      return;
    }

    setIsRemoving(true);
    setError("");

    try {
      const response = await fetch("/api/meals", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: removeMemberId,
          month,
          date,
        }),
      });

      if (!response.ok) {
        setError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorMealNotFound")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.mealRemoved"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      setError(t(lang, "pages.mealBoard.errorMealNotFound"));
    } finally {
      setIsRemoving(false);
    }
  }

  async function handleAddEgg() {
    const date = Number.parseInt(eggDate, 10);
    const pieces = Number.parseInt(eggPieces, 10);
    const eggMemberId = eggMember?._id?.toString();

    if (!eggMemberId || !Number.isInteger(date)) {
      setEggError(t(lang, "pages.mealBoard.errorEggNotManager"));
      return;
    }
    if (!Number.isInteger(pieces) || pieces < 1) {
      setEggError(t(lang, "pages.mealBoard.errorPieces"));
      return;
    }

    setIsAddingEgg(true);
    setEggError("");

    try {
      const response = await fetch("/api/eggs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: eggMemberId,
          month,
          date,
          pieces,
        }),
      });

      if (!response.ok) {
        setEggError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorEggNotManager")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.eggAdded"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      setEggError(t(lang, "pages.mealBoard.errorEggNotManager"));
    } finally {
      setIsAddingEgg(false);
    }
  }

  async function handleRemoveEgg() {
    const date = Number.parseInt(eggDate, 10);
    const eggMemberId = eggMember?._id?.toString();

    if (!eggMemberId || !Number.isInteger(date)) {
      setEggError(t(lang, "pages.mealBoard.errorEggNotManager"));
      return;
    }

    setIsRemovingEgg(true);
    setEggError("");

    try {
      const response = await fetch("/api/eggs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: eggMemberId,
          month,
          date,
        }),
      });

      if (!response.ok) {
        setEggError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorEggNotFound")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.eggRemoved"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      setEggError(t(lang, "pages.mealBoard.errorEggNotFound"));
    } finally {
      setIsRemovingEgg(false);
    }
  }

  async function handleAddGuest() {
    if (guestSubmitRef.current) return;

    const date = Number.parseInt(guestDate, 10);
    const meals = Number.parseInt(guestMealCount, 10);

    if (!Number.isInteger(date)) {
      setGuestError(t(lang, "pages.mealBoard.errorGuestNotManager"));
      return;
    }
    if (!Number.isInteger(meals) || meals < 1 || meals > 3) {
      setGuestError(t(lang, "pages.mealBoard.errorMeals"));
      return;
    }

    guestSubmitRef.current = true;
    setIsAddingGuest(true);
    setGuestError("");

    try {
      const response = await fetch("/api/guest-meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          date,
          meals,
        }),
      });

      if (!response.ok) {
        guestSubmitRef.current = false;
        setGuestError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorGuestNotManager")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.guestAdded"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      guestSubmitRef.current = false;
      setGuestError(t(lang, "pages.mealBoard.errorGuestNotManager"));
    } finally {
      setIsAddingGuest(false);
    }
  }

  async function handleRemoveGuest() {
    const date = Number.parseInt(guestDate, 10);

    if (!Number.isInteger(date)) {
      setGuestError(t(lang, "pages.mealBoard.errorGuestNotManager"));
      return;
    }

    setIsRemovingGuest(true);
    setGuestError("");

    try {
      const response = await fetch("/api/guest-meals", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          date,
        }),
      });

      if (!response.ok) {
        setGuestError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorGuestNotFound")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.guestRemoved"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      setGuestError(t(lang, "pages.mealBoard.errorGuestNotFound"));
    } finally {
      setIsRemovingGuest(false);
    }
  }

  async function handleAddGuestPayment() {
    if (guestPaymentSubmitRef.current) return;

    const date = Number.parseInt(guestPaymentDate, 10);
    const amount = Number.parseFloat(guestPaymentAmount);

    if (!Number.isInteger(date)) {
      setGuestPaymentError(t(lang, "pages.mealBoard.errorGuestPaymentNotManager"));
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setGuestPaymentError(t(lang, "pages.mealBoard.guestPaymentError"));
      return;
    }

    guestPaymentSubmitRef.current = true;
    setIsAddingGuestPayment(true);
    setGuestPaymentError("");

    try {
      const response = await fetch("/api/guest-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          date,
          amount,
        }),
      });

      if (!response.ok) {
        guestPaymentSubmitRef.current = false;
        setGuestPaymentError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorGuestPaymentNotManager")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.guestPaymentAdded"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      guestPaymentSubmitRef.current = false;
      setGuestPaymentError(t(lang, "pages.mealBoard.errorGuestPaymentNotManager"));
    } finally {
      setIsAddingGuestPayment(false);
    }
  }

  async function handleDeleteGuestPayment(id: string) {
    setDeletingGuestPaymentId(id);
    setGuestPaymentDeleteError("");

    try {
      const response = await fetch("/api/guest-payments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!response.ok) {
        setGuestPaymentDeleteError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.errorGuestPaymentNotManager")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.guestPaymentRemoved"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      setGuestPaymentDeleteError(
        t(lang, "pages.mealBoard.errorGuestPaymentNotManager")
      );
    } finally {
      setDeletingGuestPaymentId(null);
    }
  }

  async function handleMealOffRequest() {
    setRequestingMealOff(true);
    setError("");

    try {
      const response = await fetch("/api/meal-off", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: currentMember._id?.toString(),
          month,
          date: today,
        }),
      });

      if (!response.ok) {
        setError(
          await readServerError(
            response,
            t(lang, "pages.mealBoard.mealOffTimeOver")
          )
        );
        return;
      }
      flashToast({
        title: t(lang, "pages.mealBoard.mealOffRequested"),
        variant: "success",
      });
      window.location.reload();
    } catch {
      setError(t(lang, "pages.mealBoard.mealOffTimeOver"));
    } finally {
      setRequestingMealOff(false);
    }
  }

  async function handleMealOffDecision(
    requestId: string,
    decision: "approved" | "rejected"
  ) {
    setDecidingRequestId(requestId);
    setMealOffError("");
    setMealOffNotice("");

    try {
      const response = await fetch("/api/meal-off", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, decision }),
      });

      if (!response.ok) {
        throw new Error(
          await readServerError(
            response,
            t(
              lang,
              decision === "approved"
                ? "pages.mealBoard.errorApprove"
                : "pages.mealBoard.errorReject"
            )
          )
        );
      }

      const data: unknown = await response.json();
      const updated =
        typeof data === "object" && data !== null && "request" in data
          ? (data as { request?: MealOffRequestView }).request
          : undefined;

      if (updated?.id) {
        setMealOffRequestItems((previous) =>
          previous.map((request) =>
            request.id === updated.id ? updated : request
          )
        );
      }

      const noticeText = t(
        lang,
        decision === "approved"
          ? "pages.mealBoard.approvedNotice"
          : "pages.mealBoard.rejectedNotice"
      );
      setMealOffNotice(noticeText);
      toast({
        title: noticeText,
        variant: decision === "approved" ? "success" : "info",
      });
    } catch (caught) {
      setMealOffError(
        caught instanceof Error && caught.message
          ? caught.message
          : t(lang, "pages.mealBoard.errorDecision")
      );
    } finally {
      setDecidingRequestId(null);
    }
  }

  return (
    <div className="space-y-6">
      {isManager && (
        <CollapsibleEntry
          title={t(lang, "pages.mealBoard.addMeal")}
          subtitle={t(lang, "pages.mealBoard.mealEntryHintMulti")}
          icon={<UtensilsCrossed className="size-4" />}
          className="animate-fade-in-up delay-1"
        >

          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <fieldset
              aria-label={t(lang, "pages.mealBoard.membersLabel")}
              disabled={isAdding || isRemoving}
              className="min-w-0 flex-1 rounded-lg border app-border p-2 lg:min-w-[240px]"
            >
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wide app-text-muted">
                  {t(lang, "pages.mealBoard.membersLabel")}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllMembers}
                    disabled={allMembersSelected}
                    className="rounded-md px-1.5 py-0.5 text-xs font-semibold app-text-emerald transition-colors hover:app-surface-strong disabled:opacity-40"
                  >
                    {t(lang, "pages.mealBoard.selectAll")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMemberIds([])}
                    disabled={selectedMemberIds.length === 0}
                    className="rounded-md px-1.5 py-0.5 text-xs font-semibold app-text-muted transition-colors hover:app-surface-strong disabled:opacity-40"
                  >
                    {t(lang, "pages.mealBoard.clearSelection")}
                  </button>
                </div>
              </div>
              <div className="grid max-h-44 grid-cols-1 gap-0.5 overflow-y-auto sm:grid-cols-2">
                {sortedRegularMembers.map((member) => {
                  const memberId = member._id!.toString();
                  const checked = selectedMemberIds.includes(memberId);
                  return (
                    <label
                      key={memberId}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2.5 text-sm transition-colors hover:app-surface-strong",
                        checked ? "app-text-emerald" : "app-text"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMemberSelection(memberId)}
                        className="size-4 shrink-0 accent-violet-500"
                      />
                      <span className="truncate">{member.name}</span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-1 px-2 text-[11px] app-text-faint">
                {t(lang, "pages.mealBoard.selectedCount").replace(
                  "{count}",
                  String(selectedMemberIds.length)
                )}
              </p>
            </fieldset>

            <div className="min-w-0 flex-1 lg:min-w-[170px]">
              <label htmlFor="meal-date" className={labelClass}>
                {t(lang, "pages.mealBoard.dateLabel")}
              </label>
              <select
                id="meal-date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                className={fieldClass}
                disabled={isAdding || isRemoving}
              >
                {days.map((day) => (
                  <option key={day} value={String(day)}>
                    {dateOptionLabel(day)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className={labelClass}>
                {t(lang, "pages.mealBoard.mealsPerEntry")}
              </span>
              <div
                role="group"
                aria-label={t(lang, "pages.mealBoard.mealsPerEntry")}
                className="inline-flex rounded-lg border app-border app-inset p-1"
              >
                {MEAL_COUNTS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={mealCount === value}
                    onClick={() => setMealCount(value)}
                    className={cn(
                      "app-button-motion min-h-11 min-w-12 rounded-md px-3 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70",
                      mealCount === value
                        ? "app-primary-button shadow-sm"
                        : "app-text-muted hover:app-surface-strong hover:app-text"
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                className="app-primary-button h-12 flex-1 px-5 sm:h-10 sm:flex-none"
                onClick={handleAddMeal}
                disabled={isAdding || isRemoving || selectedMemberIds.length === 0}
              >
                {isAdding ? (
                  <span className="app-spinner" aria-hidden="true" />
                ) : (
                  <Plus className="size-4" />
                )}
                <span>
                  {isAdding ? "..." : t(lang, "pages.mealBoard.addButton")}
                </span>
              </Button>
            </div>
          </div>

          {/* Removal is kept as a separate single-member flow (same DELETE API). */}
          <div className="mt-3 flex flex-col gap-2 border-t app-border pt-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 sm:max-w-xs">
              <label htmlFor="meal-remove-member" className={labelClass}>
                {t(lang, "pages.mealBoard.removeMemberLabel")}
              </label>
              <select
                id="meal-remove-member"
                value={removeMemberId}
                onChange={(event) => setRemoveMemberId(event.target.value)}
                className={fieldClass}
                disabled={isAdding || isRemoving}
              >
                <option value="" disabled>
                  {t(lang, "pages.mealBoard.removeMemberLabel")}
                </option>
                {sortedRegularMembers.map((member) => (
                  <option
                    key={member._id?.toString()}
                    value={member._id!.toString()}
                  >
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="destructive"
              className="glass h-12 border-red-600/30 bg-red-600/20 transition-colors hover:bg-red-600/30 sm:h-10"
              onClick={handleRemoveMeal}
              disabled={isRemoving || isAdding || !removeMemberId}
            >
              {isRemoving ? (
                <span className="app-spinner" aria-hidden="true" />
              ) : (
                <Minus className="size-4" />
              )}
              <span>
                {isRemoving ? "..." : t(lang, "pages.mealBoard.removeButton")}
              </span>
            </Button>
          </div>

          {mealResult && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 break-words rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-sm app-text-emerald"
            >
              {mealResult}
            </p>
          )}

          {error && (
            <p
              role="alert"
              aria-live="assertive"
              className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
            >
              {error}
            </p>
          )}
        </CollapsibleEntry>
      )}

      {isManager && eggMember && (
        <CollapsibleEntry
          title={t(lang, "pages.mealBoard.eggEntry")}
          subtitle={`${eggMember.name} · ${t(lang, "pages.mealBoard.pricePerPiece")} ৳${EGG_PRICE_PER_PIECE}`}
          icon={<Egg className="size-4" />}
          iconClassName="app-icon-amber"
          className="animate-fade-in-up delay-2"
        >

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="egg-date" className={labelClass}>
                {t(lang, "pages.mealBoard.dateLabel")}
              </label>
              <select
                id="egg-date"
                value={eggDate}
                onChange={(event) => setEggDate(event.target.value)}
                className={fieldClass}
                disabled={isAddingEgg || isRemovingEgg}
              >
                {days.map((day) => (
                  <option key={day} value={String(day)}>
                    {dateOptionLabel(day)}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-32">
              <label htmlFor="egg-pieces" className={labelClass}>
                {t(lang, "pages.mealBoard.piecesLabel")}
              </label>
              <input
                id="egg-pieces"
                type="number"
                inputMode="numeric"
                min={1}
                value={eggPieces}
                onChange={(event) => setEggPieces(event.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="flex gap-2">
              <Button
                className="app-primary-button h-12 flex-1 px-5 sm:h-10 sm:flex-none"
                onClick={handleAddEgg}
                disabled={isAddingEgg}
              >
                {isAddingEgg ? (
                  <span className="app-spinner" aria-hidden="true" />
                ) : (
                  <Plus className="size-4" />
                )}
                <span>
                  {isAddingEgg ? "..." : t(lang, "pages.mealBoard.addButton")}
                </span>
              </Button>
              <Button
                variant="destructive"
                className="glass h-12 border-red-600/30 bg-red-600/20 transition-colors hover:bg-red-600/30 sm:h-10"
                onClick={handleRemoveEgg}
                disabled={isRemovingEgg}
              >
                {isRemovingEgg ? (
                  <span className="app-spinner" aria-hidden="true" />
                ) : (
                  <Minus className="size-4" />
                )}
                <span>
                  {isRemovingEgg
                    ? "..."
                    : t(lang, "pages.mealBoard.removeButton")}
                </span>
              </Button>
            </div>
          </div>

          {eggError && (
            <p
              role="alert"
              aria-live="assertive"
              className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
            >
              {eggError}
            </p>
          )}
        </CollapsibleEntry>
      )}

      {isManager && guestMember && (
        <CollapsibleEntry
          title={t(lang, "pages.mealBoard.guestEntry")}
          subtitle={`${guestMember.name} · ৳${GUEST_RATE_PER_MEAL} / ${t(lang, "pages.mealBoard.mealsUnit")}`}
          icon={<Users className="size-4" />}
          iconClassName="app-icon-amber"
          className="animate-fade-in-up delay-2"
        >

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="guest-date" className={labelClass}>
                {t(lang, "pages.mealBoard.dateLabel")}
              </label>
              <select
                id="guest-date"
                value={guestDate}
                onChange={(event) => setGuestDate(event.target.value)}
                className={fieldClass}
                disabled={isAddingGuest || isRemovingGuest}
              >
                {days.map((day) => (
                  <option key={day} value={String(day)}>
                    {dateOptionLabel(day)}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-32">
              <label htmlFor="guest-meals" className={labelClass}>
                {t(lang, "pages.mealBoard.guestMealsLabel")}
              </label>
              <input
                id="guest-meals"
                type="number"
                inputMode="numeric"
                min={1}
                max={3}
                value={guestMealCount}
                onChange={(event) => setGuestMealCount(event.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="flex gap-2">
              <Button
                className="app-primary-button h-12 flex-1 px-5 sm:h-10 sm:flex-none"
                onClick={handleAddGuest}
                disabled={isAddingGuest}
              >
                {isAddingGuest ? (
                  <span className="app-spinner" aria-hidden="true" />
                ) : (
                  <Plus className="size-4" />
                )}
                <span>
                  {isAddingGuest ? "..." : t(lang, "pages.mealBoard.addButton")}
                </span>
              </Button>
              <Button
                variant="destructive"
                className="glass h-12 border-red-600/30 bg-red-600/20 transition-colors hover:bg-red-600/30 sm:h-10"
                onClick={handleRemoveGuest}
                disabled={isRemovingGuest}
              >
                {isRemovingGuest ? (
                  <span className="app-spinner" aria-hidden="true" />
                ) : (
                  <Minus className="size-4" />
                )}
                <span>
                  {isRemovingGuest
                    ? "..."
                    : t(lang, "pages.mealBoard.removeButton")}
                </span>
              </Button>
            </div>
          </div>

          {guestError && (
            <p
              role="alert"
              aria-live="assertive"
              className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
            >
              {guestError}
            </p>
          )}
        </CollapsibleEntry>
      )}

      <section className="glass-strong overflow-hidden rounded-2xl border app-border p-4 animate-fade-in-up delay-1">
        <h3 className="mb-3 text-base font-semibold app-text sm:text-lg">
          {t(lang, "pages.mealBoard.registerGrid")}
        </h3>
        <p className="mb-2 text-[11px] app-text-faint lg:hidden" aria-hidden="true">⟵ {t(lang, "common.scrollHint")} ⟶</p>
        <div className="register-scroll overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-max text-sm app-text">
            <caption className="sr-only">{t(lang, "pages.mealBoard.registerGrid")}</caption>
            <thead>
              <tr className="border-b app-border-strong">
                <th scope="col" className="sticky left-0 z-10 app-sticky min-w-36 px-3 py-3 text-left font-medium app-text-muted backdrop-blur-sm">
                  {t(lang, "pages.mealBoard.memberTotal")}
                </th>
                {days.map((day) => {
                  const friday = isFriday(day, month);
                  return (
                    <th
                      key={day}
                      scope="col"
                      className={cn(
                        "min-w-11 px-1 py-3 text-center align-bottom font-medium",
                        friday
                          ? "bg-violet-500/10 app-text-emerald"
                          : "app-text-muted"
                      )}
                    >
                      <span className="flex flex-col items-center gap-0.5">
                        <span className="flex items-center gap-1 text-sm">
                          {day}
                          {friday && (
                            <span
                              className="size-1.5 rounded-full bg-fuchsia-400"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-normal uppercase tracking-wide",
                            friday ? "app-text-emerald opacity-80" : "app-text-faint"
                          )}
                        >
                          {weekdayShort(day)}
                        </span>
                      </span>
                    </th>
                  );
                })}
                <th scope="col" className="sticky right-0 z-10 app-sticky min-w-16 px-3 py-3 text-right font-medium app-text-muted backdrop-blur-sm">
                  {t(lang, "pages.mealBoard.memberTotal")}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedRegularMembers.map((member) => {
                const memberId = member._id?.toString() ?? "";
                return (
                  <tr
                    key={memberId}
                    className="border-b app-border transition-colors hover:app-surface-strong"
                  >
                    <td className="sticky left-0 z-10 app-sticky backdrop-blur-sm min-w-36 px-3 py-3 font-medium">
                      {member.name}
                    </td>
                    {days.map((day) => {
                      const key = `${memberId}-${day}`;
                      const count = mealsMap.get(key);
                      const mealOff = mealOffMap.get(key) ?? null;
                      const isOff = mealOff
                        ? isMealOffVisible(mealOff.status)
                        : false;

                      return (
                        <td key={day} className="relative min-w-11 px-1 py-3 text-center">
                          {isOff ? (
                            <span
                              className={cn(
                                "text-xs",
                                mealOff && isMealOffApproved(mealOff.status)
                                  ? "app-text-emerald"
                                  : "app-text-warning"
                              )}
                            >
                              {mealOff && isMealOffApproved(mealOff.status)
                                ? "✓"
                                : "○"}
                            </span>
                          ) : (
                            <span
                              className={cn(
                                "font-medium",
                                day === today
                                  ? "rounded app-tint-emerald px-1.5 py-0.5"
                                  : "",
                                count === undefined
                                  ? "app-text-faint"
                                  : "app-text"
                              )}
                            >
                              {count ?? "—"}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="sticky right-0 z-10 app-sticky backdrop-blur-sm min-w-16 px-3 py-3 text-right font-bold">
                      {days.reduce(
                        (sum, day) => sum + (mealsMap.get(`${memberId}-${day}`) ?? 0),
                        0
                      )}
                    </td>
                  </tr>
                );
              })}

              {sortedEggMembers.length > 0 ? (
                <>
                  <tr className="bg-violet-500/10">
                    <td
                      colSpan={days.length + 2}
                      className="px-3 py-2.5 font-semibold app-text-emerald"
                    >
                      {t(lang, "pages.mealBoard.eggCount")}
                    </td>
                  </tr>
                  {sortedEggMembers.map((member) => {
                    const memberId = member._id?.toString() ?? "";
                    return (
                      <tr
                        key={memberId}
                        className="border-b app-border transition-colors hover:app-surface-strong"
                      >
                        <td className="sticky left-0 z-10 app-sticky backdrop-blur-sm min-w-36 px-3 py-3 font-medium">
                          {member.name}
                        </td>
                        {days.map((day) => {
                          const pieces = eggMap.get(`${memberId}-${day}`);
                          return (
                            <td key={day} className="min-w-11 px-1 py-3 text-center">
                              <span
                                className={cn(
                                  "font-medium",
                                  day === today
                                    ? "rounded app-tint-emerald px-1.5 py-0.5"
                                    : "",
                                  pieces === undefined
                                    ? "app-text-faint"
                                    : "app-text-emerald"
                                )}
                              >
                                {pieces ?? "—"}
                              </span>
                            </td>
                          );
                        })}
                        <td className="sticky right-0 z-10 app-sticky backdrop-blur-sm min-w-16 px-3 py-3 text-right font-bold app-text-emerald">
                          {days.reduce(
                            (sum, day) => sum + (eggMap.get(`${memberId}-${day}`) ?? 0),
                            0
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </>
              ) : null}

              <tr className="app-surface-strong font-bold">
                <td className="sticky left-0 z-10 app-sticky backdrop-blur-sm min-w-36 px-3 py-3">
                  {t(lang, "pages.mealBoard.dailyTotal")}
                </td>
                {days.map((day) => (
                  <td key={day} className="min-w-11 px-1 py-3 text-center">
                    {sortedRegularMembers.reduce(
                      (sum, member) =>
                        sum +
                        (mealsMap.get(`${member._id?.toString() ?? ""}-${day}`) ??
                          0),
                      0
                    )}
                  </td>
                ))}
                <td className="sticky right-0 z-10 app-sticky backdrop-blur-sm min-w-16 px-3 py-3 text-right">
                  {days.reduce(
                    (sum, day) =>
                      sum +
                      sortedRegularMembers.reduce(
                        (memberSum, member) =>
                          memberSum +
                          (mealsMap.get(
                            `${member._id?.toString() ?? ""}-${day}`
                          ) ?? 0),
                        0
                      ),
                    0
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {guestMember && (
        <section className={cn(cardClass, "animate-fade-in-up delay-2")}>
          <div className="mb-4 flex items-center gap-2.5">
            <div className={cn(iconWrapBase, "app-icon-amber")}>
              <Users className="size-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold app-text">
                {t(lang, "pages.mealBoard.guestSection")}
              </h3>
              <p className="text-xs app-text-faint">{guestMember.name}</p>
            </div>
          </div>

          {guestEntries.length === 0 && guestPayments.length === 0 ? (
            <p className="rounded-lg border app-border app-surface px-3 py-2 text-sm app-text-faint">
              {t(lang, "pages.mealBoard.guestNoEntries")}
            </p>
          ) : (
            <>
              {guestEntries.length > 0 && (
                <div className="space-y-2">
                  {guestEntries.map((entry) => (
                    <div
                      key={entry.date}
                      className="glass flex flex-col gap-2 rounded-lg p-3 transition-colors hover:app-surface-strong sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-8 items-center justify-center rounded-full app-tint-amber text-sm font-medium app-text-amber">
                          {guestMember.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium app-text">
                            {dateOptionLabel(entry.date)}
                          </p>
                          <p className="text-xs app-text-muted">
                            {entry.meals} {t(lang, "pages.mealBoard.mealsUnit")}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold app-text-amber">
                          ৳{entry.meals * entry.ratePerMeal}
                        </p>
                        <p className="text-xs app-text-faint">
                          {entry.meals} × ৳{entry.ratePerMeal}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 space-y-1.5 rounded-lg border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="app-text-muted">
                    {t(lang, "pages.mealBoard.guestBilled")}
                  </span>
                  <span className="font-semibold app-text-amber">
                    {guestTotalMeals} {t(lang, "pages.mealBoard.mealsUnit")} · ৳
                    {guestTotalAmount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="app-text-muted">
                    {t(lang, "pages.mealBoard.guestPaid")}
                  </span>
                  <span className="font-semibold app-text-emerald">
                    ৳{guestPaidTotal}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-amber-400/20 pt-1.5">
                  <span className="app-text-muted">
                    {t(lang, "pages.mealBoard.guestDue")}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      guestDueAmount > 0 ? "app-text-danger" : "app-text-emerald"
                    )}
                  >
                    ৳{guestDueAmount}
                  </span>
                </div>
              </div>

              {guestPayments.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wide app-text-faint">
                    {t(lang, "pages.mealBoard.guestPaymentsList")}
                  </p>
                  <div className="space-y-1.5">
                    {guestPayments.map((payment) => (
                      <div
                        key={payment.id}
                        className="glass flex items-center justify-between rounded-lg px-3 py-2 text-sm"
                      >
                        <span className="app-text">
                          {dateOptionLabel(payment.date)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold app-text-emerald">
                            ৳{payment.amount}
                          </span>
                          {isManager && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-lg app-text-danger transition-colors hover:bg-red-500/10 hover:text-red-200"
                              onClick={() =>
                                handleDeleteGuestPayment(payment.id)
                              }
                              disabled={
                                deletingGuestPaymentId === payment.id
                              }
                              aria-label={t(
                                lang,
                                "pages.mealBoard.removeButton"
                              )}
                            >
                              {deletingGuestPaymentId === payment.id ? (
                                <span className="size-4 animate-spin rounded-full border-2 border-red-300/30 border-t-red-300" />
                              ) : (
                                <Trash2 className="size-4" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {guestPaymentDeleteError && (
                    <p
                      role="alert"
                      aria-live="assertive"
                      className="mt-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
                    >
                      {guestPaymentDeleteError}
                    </p>
                  )}
                </div>
              )}

              {isManager && (
                <CollapsibleEntry
                  variant="compact"
                  title={t(lang, "pages.mealBoard.guestPaymentTitle")}
                  icon={<Wallet className="size-3.5" />}
                  iconClassName="app-icon-amber"
                  className="mt-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1">
                      <label htmlFor="guest-payment-date" className={labelClass}>
                        {t(lang, "pages.mealBoard.dateLabel")}
                      </label>
                      <select
                        id="guest-payment-date"
                        value={guestPaymentDate}
                        onChange={(event) =>
                          setGuestPaymentDate(event.target.value)
                        }
                        className={fieldClass}
                        disabled={isAddingGuestPayment}
                      >
                        {days.map((day) => (
                          <option key={day} value={String(day)}>
                            {dateOptionLabel(day)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="w-full sm:w-36">
                      <label htmlFor="guest-payment-amount" className={labelClass}>
                        {t(lang, "pages.mealBoard.guestPaymentAmount")}
                      </label>
                      <input
                        id="guest-payment-amount"
                        type="number"
                        inputMode="decimal"
                        min={1}
                        value={guestPaymentAmount}
                        onChange={(event) =>
                          setGuestPaymentAmount(event.target.value)
                        }
                        className={fieldClass}
                        placeholder="৳"
                        disabled={isAddingGuestPayment}
                      />
                    </div>

                    <Button
                      className="app-primary-button h-12 flex-1 px-5 sm:h-10 sm:flex-none"
                      onClick={handleAddGuestPayment}
                      disabled={isAddingGuestPayment}
                    >
                      {isAddingGuestPayment ? (
                        <span className="app-spinner" aria-hidden="true" />
                      ) : (
                        <Wallet className="size-4" />
                      )}
                      <span>
                        {isAddingGuestPayment
                          ? "..."
                          : t(lang, "pages.mealBoard.guestPaymentButton")}
                      </span>
                    </Button>
                  </div>

                  {guestPaymentError && (
                    <p
                      role="alert"
                      aria-live="assertive"
                      className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
                    >
                      {guestPaymentError}
                    </p>
                  )}
                </CollapsibleEntry>
              )}
            </>
          )}
        </section>
      )}

      {isManager && (
        <section className={cn(cardClass, "animate-fade-in-up delay-3")}>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className={cn(iconWrapBase, "app-icon-emerald")}>
                <ShieldCheck className="size-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold app-text sm:text-lg">
                  {t(lang, "pages.mealBoard.mealOffRequestsList")}
                </h3>
                <p className="text-xs app-text-faint">
                  {t(lang, "pages.mealBoard.pendingCount").replace(
                    "{count}",
                    String(pendingMealOffCount)
                  )}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label={t(lang, "pages.mealBoard.mealOffRequestsList")}
              className="inline-flex w-fit rounded-lg border app-border app-inset p-1"
            >
              <button
                type="button"
                aria-pressed={mealOffFilter === "pending"}
                onClick={() => setMealOffFilter("pending")}
                className={cn(
                  "app-button-motion rounded-md px-3 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70",
                  mealOffFilter === "pending"
                    ? "app-primary-button"
                    : "app-text-muted hover:app-surface-strong hover:app-text"
                )}
              >
                {t(lang, "pages.mealBoard.pendingOnly")}
              </button>
              <button
                type="button"
                aria-pressed={mealOffFilter === "all"}
                onClick={() => setMealOffFilter("all")}
                className={cn(
                  "app-button-motion rounded-md px-3 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70",
                  mealOffFilter === "all"
                    ? "app-primary-button"
                    : "app-text-muted hover:app-surface-strong hover:app-text"
                )}
              >
                {t(lang, "pages.mealBoard.allRequests")}
              </button>
            </div>
          </div>

          {mealOffError && (
            <p
              role="alert"
              aria-live="assertive"
              className="mb-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
            >
              {mealOffError}
            </p>
          )}
          {mealOffNotice && (
            <p
              role="status"
              aria-live="polite"
              className="mb-3 rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-sm app-text-emerald"
            >
              {mealOffNotice}
            </p>
          )}

          {visibleMealOffRequests.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border app-border app-surface px-4 py-10 text-center">
              <div className="flex size-11 items-center justify-center rounded-xl app-icon-emerald">
                <ShieldCheck className="size-5" />
              </div>
              <p className="text-sm font-medium app-text">
                {t(
                  lang,
                  mealOffFilter === "pending"
                    ? "pages.mealBoard.noPendingRequests"
                    : "pages.mealBoard.noRequests"
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleMealOffRequests.map((request) => {
                const member = regularMembers.find(
                  (m) => m._id?.toString() === request.memberId
                );
                const isDeciding = decidingRequestId === request.id;

                return (
                  <div
                    key={request.id}
                    className="glass flex flex-col gap-3 rounded-xl border app-border p-3 transition-colors hover:app-surface-strong md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl app-icon-emerald">
                        <span className="text-sm font-medium app-text-emerald">
                          {member?.name?.charAt(0) ?? "?"}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium app-text">
                            {member?.name ??
                              t(lang, "pages.mealBoard.unknownMember")}
                          </p>
                          <span
                            className={cn(
                              "rounded px-2 py-0.5 text-[11px] font-medium",
                              mealOffStatusClass(request.status)
                            )}
                          >
                            {t(lang, `pages.mealBoard.${request.status}`)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs app-text-muted">
                          {t(lang, "pages.mealBoard.date")} {request.date} ·{" "}
                          {request.month}
                        </p>
                        <p className="mt-0.5 text-[11px] app-text-faint">
                          {t(lang, "pages.mealBoard.requestedAt")}:{" "}
                          {formatRequestTime(request.createdAt, lang)}
                        </p>
                        {request.status !== "pending" && (
                          <p className="mt-0.5 text-[11px] app-text-faint">
                            {t(lang, "pages.mealBoard.decidedAt")}:{" "}
                            {formatRequestTime(request.decidedAt, lang)}
                            {request.decidedByName
                              ? ` · ${t(lang, "pages.mealBoard.decidedBy")}: ${request.decidedByName}`
                              : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    {request.status === "pending" ? (
                      <div className="flex shrink-0 gap-2 md:justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="glass app-text-danger transition-colors hover:bg-red-500/10"
                          onClick={() =>
                            void handleMealOffDecision(request.id, "rejected")
                          }
                          disabled={isDeciding}
                        >
                          {isDeciding ? (
                            <span className="app-spinner" aria-hidden="true" />
                          ) : (
                            <X className="size-4" />
                          )}
                          {t(lang, "pages.mealBoard.reject")}
                        </Button>
                        <Button
                          size="sm"
                          className="app-primary-button"
                          onClick={() =>
                            void handleMealOffDecision(request.id, "approved")
                          }
                          disabled={isDeciding}
                        >
                          {isDeciding ? (
                            <span className="app-spinner" aria-hidden="true" />
                          ) : (
                            <Check className="size-4" />
                          )}
                          {t(lang, "pages.mealBoard.approve")}
                        </Button>
                      </div>
                    ) : (
                      <div className="shrink-0 text-xs app-text-muted md:text-right">
                        {formatRequestTime(request.decidedAt, lang)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {!isManager && currentMember.type === "regular" && currentMember.isActive && (
        <CollapsibleEntry
          title={t(lang, "pages.mealBoard.mealOffRequest")}
          icon={<Clock className="size-4" />}
          className="animate-fade-in-up delay-2"
        >
          {error && (
            <p
              role="alert"
              aria-live="assertive"
              className="mb-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm app-text-danger"
            >
              {error}
            </p>
          )}
          {currentUserMealOff ? (
            <div className="glass flex flex-col gap-3 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Clock
                  className={cn(
                    "size-5",
                    currentUserMealOff.status === "approved"
                      ? "app-text-emerald"
                      : currentUserMealOff.status === "rejected"
                        ? "app-text-danger"
                        : "app-text-warning"
                  )}
                />
                <div>
                  <p className="font-medium app-text">
                    {t(lang, "pages.mealBoard.mealOffRequested")}
                  </p>
                  <p className="text-xs app-text-muted">
                    {t(lang, `pages.mealBoard.${currentUserMealOff.status}`)} ·{" "}
                    {formatRequestTime(
                      currentUserMealOff.decidedAt ??
                        currentUserMealOff.createdAt,
                      lang
                    )}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded px-2 py-1 text-xs font-medium",
                  mealOffStatusClass(currentUserMealOff.status)
                )}
              >
                {t(lang, `pages.mealBoard.${currentUserMealOff.status}`)}
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="app-text-muted">
                {t(lang, "pages.mealBoard.mealOffButton")}
              </p>
              {/*
                Deliberately NOT the shared Button: its base style fades
                disabled buttons to 50% opacity, which washed this button
                out to a pale bar with unreadable white text in light mode
                (it is disabled whenever the 10 AM cutoff has passed).
                These explicit theme-aware colors keep every state
                readable in both themes, with no opacity fade.
              */}
              <button
                type="button"
                className="app-button-motion inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-purple-700 bg-purple-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-purple-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/70 disabled:cursor-not-allowed disabled:border-purple-700/30 disabled:bg-purple-700/10 disabled:text-purple-900 disabled:shadow-none dark:border-fuchsia-400 dark:bg-fuchsia-400 dark:text-purple-950 dark:hover:bg-pink-300 dark:disabled:border-pink-300/30 dark:disabled:bg-pink-300/10 dark:disabled:text-violet-100"
                onClick={handleMealOffRequest}
                disabled={requestingMealOff || !canRequestMealOff}
              >
                {requestingMealOff ? (
                  <span className="app-spinner" aria-hidden="true" />
                ) : (
                  t(lang, "pages.mealBoard.mealOffButton")
                )}
              </button>
              {!canRequestMealOff && (
                <p className="text-sm app-text-danger">
                  {t(lang, "pages.mealBoard.mealOffTimeOver")}
                </p>
              )}
            </div>
          )}
        </CollapsibleEntry>
      )}
    </div>
  );
}
