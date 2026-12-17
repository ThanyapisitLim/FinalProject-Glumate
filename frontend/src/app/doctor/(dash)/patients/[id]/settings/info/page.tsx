import type { Metadata } from "next";
import { Suspense } from "react";
import { InfoView } from "./info-view";

export const metadata: Metadata = { title: "ข้อมูลผู้ป่วย" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/settings/info">) {
  return (
    <Suspense fallback={null}>
      <InfoView params={params} />
    </Suspense>
  );
}
