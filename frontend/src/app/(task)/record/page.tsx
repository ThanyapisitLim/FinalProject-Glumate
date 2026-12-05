import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordForm } from "./record-form";

export const metadata: Metadata = { title: "บันทึกค่าน้ำตาล" };

export default function RecordPage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <RecordForm />
      </Suspense>
    </main>
  );
}
