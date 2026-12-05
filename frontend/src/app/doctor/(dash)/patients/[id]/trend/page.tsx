import type { Metadata } from "next";
import { Suspense } from "react";
import { TrendView } from "./trend-view";

export const metadata: Metadata = { title: "กราฟแนวโน้ม" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/trend">) {
  return (
    <Suspense fallback={null}>
      <TrendView params={params} />
    </Suspense>
  );
}
