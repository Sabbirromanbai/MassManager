import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  ChartCardSkeleton,
  MemberListCardSkeleton,
  PageHeaderSkeleton,
  StatCardsSkeleton,
} from "@/components/dashboard/skeletons";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />

      <StatCardsSkeleton
        count={5}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
      />

      <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>

      <div className="grid gap-4 md:gap-6 lg:grid-cols-3">
        <section className="glass-strong rounded-2xl border app-border p-5 md:p-6 lg:col-span-2">
          <Skeleton className="mb-4 h-5 w-32" />
          <div className="grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        </section>

        <MemberListCardSkeleton rows={5} />
      </div>
    </div>
  );
}
