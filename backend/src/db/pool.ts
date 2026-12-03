import { Pool, types } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

// คืนคอลัมน์ date เป็น "YYYY-MM-DD" ตรง ๆ ไม่แปลงเป็น Date เพราะวันจะเลื่อนตาม timezone
types.setTypeParser(types.builtins.DATE, (value) => value);

export const pool = new Pool({ connectionString });

// Neon พัก compute เมื่อไม่มีการใช้งาน ทำให้ connection ที่ว่างอยู่หลุดได้ ถ้าไม่ดัก event นี้ process จะล้ม
pool.on("error", (err) => console.error("idle database connection error:", err.message));
