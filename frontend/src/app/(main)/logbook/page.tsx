import type { Metadata } from "next";
import { Suspense } from "react";
import { LogbookView } from "./logbook-view";

export const metadata: Metadata = { title: "บันทึกระดับน้ำตาล" };

export default function LogbookPage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <LogbookView />
      </Suspense>
    </main>
  );
}
