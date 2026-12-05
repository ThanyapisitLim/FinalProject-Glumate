import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "รายงานปัญหา" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <ReportForm />
      </Suspense>
    </main>
  );
}
