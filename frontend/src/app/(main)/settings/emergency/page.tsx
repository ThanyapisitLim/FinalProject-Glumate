import type { Metadata } from "next";
import { Suspense } from "react";
import { EmergencyView } from "./emergency-view";

export const metadata: Metadata = { title: "ติดต่อฉุกเฉิน" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <EmergencyView />
      </Suspense>
    </main>
  );
}
