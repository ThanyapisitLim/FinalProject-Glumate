import type { Metadata } from "next";
import { Suspense } from "react";
import { NewRxForm } from "./new-rx-form";

export const metadata: Metadata = { title: "สั่งยาใหม่" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/meds/new">) {
  return (
    <Suspense fallback={null}>
      <NewRxForm params={params} />
    </Suspense>
  );
}
