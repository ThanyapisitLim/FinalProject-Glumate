import type { Metadata } from "next";
import { Suspense } from "react";
import { PrescriptionDetail } from "./prescription-detail";

export const metadata: Metadata = { title: "รายละเอียดคำสั่งยา" };

export default function PrescriptionPage({ params }: PageProps<"/meds/[id]">) {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <PrescriptionDetail params={params} />
      </Suspense>
    </main>
  );
}
