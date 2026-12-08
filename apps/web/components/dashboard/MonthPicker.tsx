"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCurrentMonth } from "@/lib/manager";

const MONTH_PARAM_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function isValidMonth(value: string | null): value is string {
  return value !== null && MONTH_PARAM_PATTERN.test(value);
}

function shiftMonth(monthStr: string, delta: number): string {
  const parts = monthStr.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const shifted = new Date(year, month - 1 + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}`;
}

export function MonthPicker() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const paramMonth = searchParams.get("month");
  const month = isValidMonth(paramMonth) ? paramMonth : getCurrentMonth();

  function goToMonth(newMonth: string) {
    if (!isValidMonth(newMonth)) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", newMonth);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  return (
    <div
      className="glass-subtle flex items-center gap-1 rounded-2xl px-1.5 py-1.5"
      role="group"
      aria-label="Month picker"
    >
      <Button
        variant="ghost"
        size="icon"
        className="app-text h-8 w-8 shrink-0 hover:app-surface-strong"
        onClick={() => goToMonth(shiftMonth(month, -1))}
        disabled={isPending}
        aria-label="Previous month"
      >
        <ChevronLeft className="size-4" />
      </Button>
      <input
        type="month"
        value={month}
        onChange={(event) => goToMonth(event.target.value)}
        aria-label="Select month"
        className="app-surface app-text w-[11rem] shrink-0 rounded-lg border app-border px-2 py-1.5 text-center text-sm font-medium [color-scheme:light] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70 dark:[color-scheme:dark]"
      />
      <Button
        variant="ghost"
        size="icon"
        className="app-text h-8 w-8 shrink-0 hover:app-surface-strong"
        onClick={() => goToMonth(shiftMonth(month, 1))}
        disabled={isPending}
        aria-label="Next month"
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
