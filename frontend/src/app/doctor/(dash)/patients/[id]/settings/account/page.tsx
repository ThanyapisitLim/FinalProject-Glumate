import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "./account-view";

export const metadata: Metadata = { title: "ตั้งค่าผู้ป่วย" };

export default function Page({ params }: PageProps<"/doctor/patients/[id]/settings/account">) {
  return (
    <Suspense fallback={null}>
      <AccountView params={params} />
    </Suspense>
  );
}
