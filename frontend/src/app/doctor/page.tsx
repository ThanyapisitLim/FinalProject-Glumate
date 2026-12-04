import type { Metadata } from "next";
import { Suspense } from "react";
import { DoctorDashboard } from "./doctor-dashboard";

export const metadata: Metadata = { title: "Dashboard แพทย์", robots: { index: false } };

export default function DoctorPage() {
  return (
    <main className="flex flex-1 flex-col bg-bg">
      <Suspense fallback={null}>
        <DoctorDashboard />
      </Suspense>
    </main>
  );
}
