import type { Metadata } from "next";
import { Suspense } from "react";
import { MedsView } from "./meds-view";

export const metadata: Metadata = { title: "ยาจากคุณหมอ" };

export default function MedsPage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <MedsView />
      </Suspense>
    </main>
  );
}
