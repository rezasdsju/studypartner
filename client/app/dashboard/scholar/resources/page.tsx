import { ResourcesWorkspace } from "@/components/resources/resources-workspace";

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string; group?: string }>;
}) {
  const { create, group } = await searchParams;
  return <ResourcesWorkspace initialCreate={create === "1"} defaultGroupId={group} />;
}
