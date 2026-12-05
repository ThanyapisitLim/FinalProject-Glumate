import type { Metadata } from "next";
import { Suspense } from "react";
import { TERMS } from "../content";
import { DocView } from "../doc-view";

export const metadata: Metadata = { title: "ข้อกำหนดการใช้งาน" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <DocView title="ข้อกำหนดการใช้งาน" doc={TERMS} draft />
      </Suspense>
    </main>
  );
}
