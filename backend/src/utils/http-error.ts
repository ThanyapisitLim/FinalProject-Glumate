/** Error ที่ส่ง message กลับไปให้ผู้ใช้เห็นได้ */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** แพทย์ปิดใช้งานผู้ป่วยคนนี้ (patients.disabled) · ขอรหัส / เข้าระบบ / ใช้ session เดิมไม่ได้ */
export const accountDisabled = () => new HttpError(403, "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อคลินิก");
