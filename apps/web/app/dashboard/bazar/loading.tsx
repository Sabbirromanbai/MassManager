import {
  FormCardSkeleton,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/skeletons";

export default function BazarLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <FormCardSkeleton />
      <TableCardSkeleton rows={6} />
    </div>
  );
}
