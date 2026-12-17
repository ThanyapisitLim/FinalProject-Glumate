import type { Metadata } from "next";
import { Suspense } from "react";
import { PrivacyView } from "./privacy-view";

export const metadata: Metadata = { title: "นโยบายความเป็นส่วนตัว" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <PrivacyView />
      </Suspense>
    </main>
  );
}
