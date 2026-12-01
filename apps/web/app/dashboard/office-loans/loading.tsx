import {
  PageHeaderSkeleton,
  StatCardsSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/skeletons";

export default function OfficeLoansLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <StatCardsSkeleton
        count={3}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      />
      <TableCardSkeleton rows={5} />
    </div>
  );
}
