import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/** bucket แบบ private: เข้าถึงผ่าน backend เท่านั้น */
const BUCKET = "rec";

// endpoint, region และ key อ่านจาก AWS_* ใน env · Neon รองรับเฉพาะ path-style
const s3 = new S3Client({ forcePathStyle: true });

export async function putFoodPhoto(patientId: string, jpeg: Buffer) {
  const key = `food/${patientId}/${randomUUID()}.jpg`;
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: jpeg, ContentType: "image/jpeg" }));
  return key;
}

export async function getFoodPhoto(key: string) {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
  if (!Body) throw new Error("empty photo body");
  return Buffer.from(await Body.transformToByteArray());
}

/** ลบไม่สำเร็จไม่ทำให้คำขอล้ม เพราะ DB ไม่ได้อ้างถึงไฟล์นี้แล้ว แต่ต้อง log ไว้ตามเก็บ */
export async function deleteFoodPhoto(key: string) {
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
  } catch (err) {
    console.error("orphaned food photo:", key, (err as Error).message);
  }
}
