import {
  MemberCardsSkeleton,
  PageHeaderSkeleton,
} from "@/components/dashboard/skeletons";

export default function MembersLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <MemberCardsSkeleton count={8} />
    </div>
  );
}
