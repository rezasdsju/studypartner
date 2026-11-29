import { Suspense } from "react";
import { FindPartners } from "@/components/partners/find-partners";
import { CardsSkeleton } from "@/components/shared/loading";

export default function FindPartnersPage() {
  return (
    <Suspense fallback={<CardsSkeleton />}>
      <FindPartners />
    </Suspense>
  );
}
