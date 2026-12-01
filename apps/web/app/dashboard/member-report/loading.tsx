import {
  FormCardSkeleton,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/skeletons";

export default function MemberReportLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <FormCardSkeleton />
      <TableCardSkeleton rows={5} />
    </div>
  );
}
