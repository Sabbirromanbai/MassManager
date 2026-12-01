import {
  PageHeaderSkeleton,
  StatCardsSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/skeletons";

export default function MonthlyLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <StatCardsSkeleton
        count={5}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      />
      <TableCardSkeleton rows={6} />
    </div>
  );
}
