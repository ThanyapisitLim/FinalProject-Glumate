import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// scrypt ใช้ได้จาก node:crypto โดยไม่ต้องเพิ่ม dependency · N = 2^15 ใช้หน่วยความจำ ~32 MB ต่อครั้ง
const PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 32;
export const MIN_PASSWORD_LENGTH = 10;

function derive(password: string, salt: Buffer, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** รูปแบบ: scrypt$N$r$p$salt$hash (base64) */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, PARAMS);
  return ["scrypt", PARAMS.N, PARAMS.r, PARAMS.p, salt.toString("base64"), key.toString("base64")].join("$");
}

// ใช้ตอนไม่พบอีเมล เพื่อให้ตอบช้าเท่ากับกรณีรหัสผิด (เดาอีเมลแพทย์จากเวลาตอบไม่ได้)
const DUMMY = hashPassword("glumate-timing-dummy");

export async function verifyPassword(password: string, stored: string | null) {
  const [scheme, n, r, p, salt, hash] = (stored ?? (await DUMMY)).split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const key = await derive(password, Buffer.from(salt, "base64"), {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: PARAMS.maxmem,
  });
  return stored !== null && key.length === expected.length && timingSafeEqual(key, expected);
}
