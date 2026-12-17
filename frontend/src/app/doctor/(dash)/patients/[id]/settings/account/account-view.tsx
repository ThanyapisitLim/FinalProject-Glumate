"use client";

import { DisableSwitch } from "@/components/doctor/disable-switch";
import { PatientNotFound, usePatientParam } from "@/components/doctor/patient-sidebar";
import { Card, PageTitle } from "@/components/doctor/ui";
import { cx } from "@/lib/format";

/** Patient settings: turn the patient's app access off or back on (patients.disabled). */
export function AccountView({ params }: { params: Promise<{ id: string }> }) {
  const p = usePatientParam(params);
  if (!p) return <PatientNotFound />;
  return (
    <>
      <PageTitle title="ตั้งค่าผู้ป่วย" />
      <Card className={cx("p-6", p.disabled && "ring-2 ring-line")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-[560px]">
            <h2 className="text-[20px] font-bold text-ink">การใช้งานแอป</h2>
            <p className="mt-2 text-[16px] leading-relaxed text-body">
              {p.disabled
                ? "ปิดใช้งานอยู่: ผู้ป่วยเข้าสู่ระบบไม่ได้ และถ้าเปิดแอปค้างไว้จะถูกออกจากระบบ ข้อมูลเดิมยังอยู่ครบ เปิดใช้งานอีกครั้งได้ทุกเมื่อ"
                : "ผู้ป่วยเข้าสู่ระบบ บันทึกค่าน้ำตาล และส่งข้อความได้ตามปกติ ถ้าปิดใช้งาน ผู้ป่วยจะเข้าสู่ระบบไม่ได้ แต่ข้อมูลเดิมยังอยู่ครบ"}
            </p>
          </div>
          <DisableSwitch patient={p} />
        </div>
      </Card>
    </>
  );
}
