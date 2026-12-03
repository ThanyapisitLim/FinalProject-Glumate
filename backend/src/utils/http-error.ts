/** Error ที่ส่ง message กลับไปให้ผู้ใช้เห็นได้ */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
