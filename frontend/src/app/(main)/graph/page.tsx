import type { Metadata } from "next";
import { Suspense } from "react";
import { GraphView } from "./graph-view";

export const metadata: Metadata = { title: "กราฟข้อมูลของฉัน" };

export default function GraphPage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <GraphView />
      </Suspense>
    </main>
  );
}
