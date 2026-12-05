import type { Metadata } from "next";
import { Suspense } from "react";
import { NewMessageForm } from "./new-message-form";

export const metadata: Metadata = { title: "ข้อความใหม่" };

export default function NewMessagePage() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <NewMessageForm />
      </Suspense>
    </main>
  );
}
