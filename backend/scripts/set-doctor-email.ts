/**
 * ตั้งอีเมล Google ที่แพทย์ใช้เข้า dashboard ให้แพทย์ที่มีอยู่ใน DB
 *   npm run doctor:email
 * เว้นอีเมลว่าง = ปิดสิทธิ์ แพทย์คนนั้นหลุดออกจาก dashboard ทันที (session ตรวจอีเมลกับ DB ทุกคำขอ)
 */
import { createInterface } from "node:readline/promises";
import { pool } from "../src/db/pool.js";
import { setDoctorEmail } from "../src/model/doctor.js";

const rl = createInterface({ input: process.stdin, output: process.stdout });

async function main() {
  const { rows } = await pool.query<{ id: string; name: string; email: string | null }>(
    `SELECT id, concat_ws(' ', concat(prefix, first_name), last_name) AS name, email FROM doctors ORDER BY created_at`,
  );
  if (!rows.length) throw new Error("ยังไม่มีแพทย์ใน DB");
  rows.forEach((d, i) => console.log(`${i + 1}. ${d.name}${d.email ? ` (${d.email})` : " (ยังไม่มีอีเมล)"}`));
  const pick = rows[Number(await rl.question("เลือกแพทย์ (หมายเลข): ")) - 1];
  if (!pick) throw new Error("ไม่มีหมายเลขนี้");

  const email = (await rl.question(`อีเมล Google ของ ${pick.name} (เว้นว่าง = ปิดสิทธิ์): `)).trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");

  await setDoctorEmail(pick.id, email || null);
  console.log(email ? `${pick.name} เข้า /doctor/login ด้วย Google (${email}) ได้แล้ว` : `ปิดสิทธิ์ ${pick.name} แล้ว`);
}

main()
  .catch((err: Error) => {
    console.error(err.message.includes("doctors_email_key") ? "อีเมลนี้ถูกใช้กับแพทย์คนอื่นแล้ว" : err.message);
    process.exitCode = 1;
  })
  .finally(() => {
    rl.close();
    void pool.end();
  });
