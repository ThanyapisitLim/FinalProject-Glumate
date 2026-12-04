import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { LinkForm } from "./link-form";

export const metadata: Metadata = { title: "เชื่อม LINE" };

export default function LinkPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <LinkForm />
      </Suspense>
    </AuthShell>
  );
}
