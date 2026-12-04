import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// endpoint, region และ key อ่านจาก AWS_* ใน env · Neon รองรับเฉพาะ path-style
const s3 = new S3Client({ forcePathStyle: true });

/** รูป JPEG ใน bucket แบบ private: เข้าถึงผ่าน backend เท่านั้น · DB เก็บ key ไม่ใช่ URL */
function photoStore(bucket: string, prefix: string) {
  return {
    async put(patientId: string, jpeg: Buffer) {
      const key = `${prefix}/${patientId}/${randomUUID()}.jpg`;
      await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: jpeg, ContentType: "image/jpeg" }));
      return key;
    },

    async get(key: string) {
      const { Body } = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!Body) throw new Error("empty photo body");
      return Buffer.from(await Body.transformToByteArray());
    },

    /** ลบไม่สำเร็จไม่ทำให้คำขอล้ม เพราะ DB ไม่ได้อ้างถึงไฟล์นี้แล้ว แต่ต้อง log ไว้ตามเก็บ */
    async delete(key: string) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch (err) {
        console.error(`orphaned photo in ${bucket}:`, key, (err as Error).message);
      }
    },
  };
}

/** รูปอาหารใน glucose_readings.food_photo_url */
export const foodPhotos = photoStore("rec", "food");
/** รูปแนบแชทใน message_attachments.file_url */
export const chatPhotos = photoStore("mes", "chat");

/** ดูเนื้อไฟล์จริง ไม่เชื่อ Content-Type ที่ browser บอก */
export const isJpeg = (b: unknown): b is Buffer =>
  Buffer.isBuffer(b) && b.length >= 4 && b.readUIntBE(0, 3) === 0xffd8ff;
