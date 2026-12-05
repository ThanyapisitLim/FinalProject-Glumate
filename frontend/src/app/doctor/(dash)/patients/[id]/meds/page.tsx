import type { Metadata } from "next";
import { Suspense } from "react";
import { MedsView } from "./meds-view";

export const metadata: Metadata = { title: "ประวัติยา" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/meds">) {
  return (
    <Suspense fallback={null}>
      <MedsView params={params} />
    </Suspense>
  );
}
