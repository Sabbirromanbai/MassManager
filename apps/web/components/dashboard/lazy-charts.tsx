"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@workspace/ui/components/skeleton";

/**
 * Client-side lazy wrappers for the dashboard's Recharts components.
 * `ssr: false` is only allowed inside a Client Component, so the dynamic
 * imports live here instead of in the Server Component page. Recharts is
 * heavy, so it now loads as a separate chunk after the dashboard shell,
 * with a same-size (h-64) skeleton in its place while it loads.
 */

function ChartLoading() {
  return <Skeleton className="h-64 w-full rounded-xl" />;
}

export const MealChart = dynamic(
  () => import("./MealChart").then((mod) => mod.MealChart),
  { ssr: false, loading: ChartLoading }
);

export const FinancialChart = dynamic(
  () => import("./FinancialChart").then((mod) => mod.FinancialChart),
  { ssr: false, loading: ChartLoading }
);
