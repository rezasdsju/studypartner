import { GroupWorkspace } from "@/components/groups/group-workspace";

export default async function GroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GroupWorkspace groupId={id} />;
}
