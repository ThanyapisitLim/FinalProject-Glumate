import type { Metadata } from "next";
import { Suspense } from "react";
import { OverviewView } from "./overview-view";

export const metadata: Metadata = { title: "ภาพรวมผู้ป่วย" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]">) {
  return (
    <Suspense fallback={null}>
      <OverviewView params={params} />
    </Suspense>
  );
}
