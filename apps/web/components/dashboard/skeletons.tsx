import { Skeleton } from "@workspace/ui/components/skeleton";
import { cn } from "cn";

/**
 * Loading-state building blocks for the dashboard routes. Each piece mirrors
 * the real component's layout (same wrappers, grids and spacing) so the page
 * does not shift when the data arrives. All colors come from theme tokens
 * (`bg-muted` via Skeleton, `app-border` / glass surfaces), so the skeletons
 * stay visible in both light and dark mode.
 */

export function PageHeaderSkeleton() {
  return (
    <div className="glass-subtle flex flex-col gap-4 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Skeleton className="size-10 shrink-0 rounded-xl sm:size-11" />
        <div className="min-w-0">
          <Skeleton className="h-6 w-44 sm:h-7 sm:w-56" />
          <Skeleton className="mt-2 h-4 w-60 max-w-full" />
        </div>
      </div>
      <Skeleton className="hidden h-9 w-44 shrink-0 rounded-full lg:block" />
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="glass rounded-2xl border app-border p-5">
      <Skeleton className="size-10 rounded-xl" />
      <div className="mt-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-2 h-7 w-24" />
      </div>
    </div>
  );
}

interface StatCardsSkeletonProps {
  count: number;
  className?: string;
}

export function StatCardsSkeleton({ count, className }: StatCardsSkeletonProps) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ChartCardSkeleton({ className }: { className?: string }) {
  return (
    <section
      className={cn(
        "glass-strong rounded-2xl border app-border p-5 md:p-6",
        className
      )}
    >
      <div className="mb-4 flex items-center gap-2.5">
        <Skeleton className="size-9 shrink-0 rounded-xl" />
        <Skeleton className="h-5 w-36" />
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </section>
  );
}

export function FormCardSkeleton() {
  return (
    <section className="glass-strong rounded-2xl border app-border p-5 md:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <Skeleton className="size-9 shrink-0 rounded-xl" />
        <div>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-1.5 h-3 w-52 max-w-full" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-12 w-32 rounded-xl sm:h-10" />
    </section>
  );
}

interface TableCardSkeletonProps {
  rows?: number;
  className?: string;
}

export function TableCardSkeleton({ rows = 6, className }: TableCardSkeletonProps) {
  return (
    <section
      className={cn(
        "glass-strong rounded-2xl border app-border p-5 md:p-6",
        className
      )}
    >
      <div className="mb-4 flex items-center gap-2.5">
        <Skeleton className="size-9 shrink-0 rounded-xl" />
        <Skeleton className="h-5 w-40" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-9 w-full rounded-lg" />
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-lg" />
        ))}
      </div>
    </section>
  );
}

export function MemberCardsSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="glass rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-1.5 h-3 w-32" />
            </div>
          </div>
          <Skeleton className="mt-3 h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function MemberListCardSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <section className="glass-strong rounded-2xl border app-border p-5 md:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <Skeleton className="size-9 shrink-0 rounded-xl" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-xl border app-border app-surface px-3 py-2.5"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-1.5 h-3 w-20" />
              </div>
            </div>
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
        ))}
      </div>
    </section>
  );
}
