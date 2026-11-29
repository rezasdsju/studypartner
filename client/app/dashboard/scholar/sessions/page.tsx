import { SessionsWorkspace } from "@/components/sessions/sessions-workspace";

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string; group?: string; invite?: string }>;
}) {
  const { create, group, invite } = await searchParams;
  return (
    <SessionsWorkspace
      initialCreate={create === "1"}
      defaultGroupId={group}
      defaultInviteeId={invite}
    />
  );
}
