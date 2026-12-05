import type { Metadata } from "next";
import { Suspense } from "react";
import { DeleteAccountForm } from "./delete-account-form";

export const metadata: Metadata = { title: "ขอลบบัญชีและข้อมูล" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col animate-page-in">
      <Suspense fallback={null}>
        <DeleteAccountForm />
      </Suspense>
    </main>
  );
}
