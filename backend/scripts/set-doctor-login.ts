/**
 * ตั้งอีเมลและรหัสผ่านสำหรับเข้า dashboard ให้แพทย์ที่มีอยู่ใน DB
 *   npm run doctor:login
 * รันใน terminal ของตัวเอง: รหัสผ่านพิมพ์แล้วไม่แสดงบนจอ และไม่ถูกเก็บใน shell history
 */
import { createInterface } from "node:readline/promises";
import { pool } from "../src/db/pool.js";
import { setDoctorLogin } from "../src/model/doctor.js";
import { MIN_PASSWORD_LENGTH, hashPassword } from "../src/utils/password.js";

const rl = createInterface({ input: process.stdin, output: process.stdout });

/** อ่านรหัสผ่านโดยไม่แสดงตัวอักษร */
async function askHidden(question: string) {
  const output = rl as unknown as { _writeToOutput?: (s: string) => void };
  const original = output._writeToOutput;
  const answer = rl.question(question);
  output._writeToOutput = (s: string) => {
    if (s.includes(question)) original?.call(rl, s);
    else if (s.includes("\n") || s.includes("\r")) original?.call(rl, "\n");
  };
  const value = await answer;
  output._writeToOutput = original;
  return value;
}

async function main() {
  const { rows } = await pool.query<{ id: string; name: string; email: string | null }>(
    `SELECT id, concat_ws(' ', concat(prefix, first_name), last_name) AS name, email FROM doctors ORDER BY created_at`,
  );
  if (!rows.length) throw new Error("ยังไม่มีแพทย์ใน DB");
  rows.forEach((d, i) => console.log(`${i + 1}. ${d.name}${d.email ? ` (${d.email})` : " (ยังไม่มี login)"}`));
  const pick = rows[Number(await rl.question("เลือกแพทย์ (หมายเลข): ")) - 1];
  if (!pick) throw new Error("ไม่มีหมายเลขนี้");

  const email = (await rl.question(`อีเมลของ ${pick.name}: `)).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");
  const password = await askHidden(`รหัสผ่าน (อย่างน้อย ${MIN_PASSWORD_LENGTH} ตัว): `);
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error("รหัสผ่านสั้นเกินไป");
  if ((await askHidden("ยืนยันรหัสผ่าน: ")) !== password) throw new Error("รหัสผ่านไม่ตรงกัน");

  await setDoctorLogin(pick.id, email, await hashPassword(password));
  console.log(`ตั้ง login ให้ ${pick.name} แล้ว เข้าได้ที่ /doctor/login`);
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
