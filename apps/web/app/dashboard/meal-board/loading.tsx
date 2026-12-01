import {
  FormCardSkeleton,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/skeletons";

export default function MealBoardLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <FormCardSkeleton />
      <TableCardSkeleton rows={8} />
    </div>
  );
}
