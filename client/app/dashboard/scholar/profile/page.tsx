import { ProfileEditor } from "@/components/profile/profile-editor";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { welcome } = await searchParams;
  return <ProfileEditor welcome={welcome === "1"} />;
}
