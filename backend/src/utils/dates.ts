/** วันนี้ (เวลาไทย) บวก/ลบจำนวนวัน เป็น "YYYY-MM-DD" */
export const bangkokDate = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

/** "YYYY-MM-DD" ที่มีจริงในปฏิทิน (2026-02-30 = false) */
export function isCalendarDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
