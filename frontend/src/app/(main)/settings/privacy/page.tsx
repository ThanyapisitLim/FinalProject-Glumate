import type { Metadata } from "next";
import { Suspense } from "react";
import { PRIVACY } from "../content";
import { DocView } from "../doc-view";

export const metadata: Metadata = { title: "นโยบายความเป็นส่วนตัว" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <DocView title="นโยบายความเป็นส่วนตัว" doc={PRIVACY} draft />
      </Suspense>
    </main>
  );
}
