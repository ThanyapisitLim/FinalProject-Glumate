import type { Metadata } from "next";
import { Suspense } from "react";
import { PatientList } from "./patient-list";

export const metadata: Metadata = { title: "ผู้ป่วยของฉัน" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <PatientList />
      </Suspense>
    </main>
  );
}
