import type { Metadata } from "next";
import { Suspense } from "react";
import { GUIDE } from "../content";
import { DocView } from "../doc-view";

export const metadata: Metadata = { title: "คู่มือการใช้งาน" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <DocView title="คู่มือการใช้งาน" doc={GUIDE} />
      </Suspense>
    </main>
  );
}
