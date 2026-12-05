import type { Metadata } from "next";
import { Suspense } from "react";
import { LogbookView } from "./logbook-view";

export const metadata: Metadata = { title: "ตารางน้ำตาล" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/logbook">) {
  return (
    <Suspense fallback={null}>
      <LogbookView params={params} />
    </Suspense>
  );
}
