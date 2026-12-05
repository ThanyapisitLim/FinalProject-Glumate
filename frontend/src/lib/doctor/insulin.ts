/** Choices for the new-prescription form. Free text in the database, so the list can grow. */
export const INSULINS = [
  { insulin: "Humulin N", kind: "NPH · ออกฤทธิ์ปานกลาง" },
  { insulin: "Actrapid", kind: "Regular insulin · ออกฤทธิ์สั้น" },
  { insulin: "NovoRapid", kind: "Insulin aspart · ออกฤทธิ์เร็ว" },
  { insulin: "Humalog", kind: "Insulin lispro · ออกฤทธิ์เร็ว" },
  { insulin: "Levemir", kind: "Insulin detemir · ออกฤทธิ์ยาว" },
  { insulin: "Lantus", kind: "Insulin glargine · ออกฤทธิ์ยาว" },
] as const;

/** "label HH:mm": the backend stores the label and the time apart (prescription_items). */
export const INJECT_TIMES = [
  "ก่อนอาหารเช้า 07:00",
  "ก่อนอาหารกลางวัน 11:30",
  "ก่อนอาหารเย็น 17:00",
  "ก่อนนอน 21:00",
] as const;

export const INJECT_SITES = ["หน้าท้อง", "ต้นแขน", "ต้นขา", "สะโพก"] as const;
