import { Suspense } from "react";
import { PatientSidebar } from "@/components/doctor/patient-sidebar";
import { DASH_WIDTH } from "@/components/doctor/ui";
import { cx } from "@/lib/format";

export default function PatientLayout({ children, params }: LayoutProps<"/doctor/patients/[id]">) {
  return (
    <div className={cx(DASH_WIDTH, "grid grid-cols-[minmax(0,1fr)] gap-6 py-6 md:py-8 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-10")}>
      <Suspense fallback={<div />}>
        <PatientSidebar params={params} />
      </Suspense>
      <main className="min-w-0">{children}</main>
    </div>
  );
}
