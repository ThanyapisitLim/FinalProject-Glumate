import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqView } from "./faq-view";

export const metadata: Metadata = { title: "คำถามที่พบบ่อย" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <FaqView />
      </Suspense>
    </main>
  );
}
