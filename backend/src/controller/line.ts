/**
 * ผูก LINE ครั้งแรกที่คลินิก (เริ่มจาก /login: กรอก HN + เบอร์ที่ยังไม่ผูก → request-otp ตอบ next: "line"):
 *   1. GET  /api/line/login     → ไปหน้า LINE (เพิ่ม LINE OA เป็นเพื่อนในหน้าเดียวกัน)
 *   2. GET  /api/line/callback  → LINE ส่งกลับมา เก็บบัญชี LINE ไว้ใน cookie 30 นาที แล้วไปหน้า /link
 *   3. POST /api/link/request   → กรอก HN + เบอร์ รหัสขึ้นใน dashboard ของแพทย์เจ้าของไข้ (ไม่ส่งไปไหน)
 *   4. POST /api/link/verify    → กรอกรหัสที่แพทย์บอก ผูก LINE แล้วเข้าสู่ระบบเลย
 */
import type { RequestHandler } from "express";
import { getProfile, findPatientByLogin, isPatientDisabled, linkLine } from "../model/patient.js";
import { accountDisabled, HttpError } from "../utils/http-error.js";
import { finishLogin, lineLoginEnabled, startLogin } from "../utils/line.js";
import { checkRequestLimit, createChallenge, devLogCode, verifyChallenge } from "../utils/otp.js";
import { lineLink, lineOauth, setSessionCookie } from "../utils/session.js";
import { parseLogin } from "./auth.js";

const LINK_PAGE = "/link";

export const startLineLogin: RequestHandler = (_req, res) => {
  if (!lineLoginEnabled()) return res.redirect(303, `${LINK_PAGE}?error=unavailable`);
  const { state, nonce, verifier, url } = startLogin();
  lineOauth.set(res, state, { nonce, verifier });
  res.redirect(303, url);
};

export const lineCallback: RequestHandler = async (req, res) => {
  const pending = lineOauth.verify(req.cookies[lineOauth.name]);
  lineOauth.clear(res);
  const { code, state, error } = req.query;
  if (error) return res.redirect(303, `${LINK_PAGE}?error=cancelled`);
  if (!pending || typeof state !== "string" || state !== pending.sub || typeof code !== "string") {
    return res.redirect(303, `${LINK_PAGE}?error=expired`);
  }
  try {
    const profile = await finishLogin(code, pending.verifier, pending.nonce);
    lineLink.set(res, profile.userId, { name: profile.name, picture: profile.picture });
    res.redirect(303, LINK_PAGE);
  } catch (err) {
    console.error("LINE login failed:", (err as Error).message);
    res.redirect(303, `${LINK_PAGE}?error=failed`);
  }
};

function linkedLine(cookies: Record<string, unknown>) {
  const line = lineLink.verify(cookies[lineLink.name]);
  if (!line) throw new HttpError(401, "กรุณากดเชื่อม LINE อีกครั้ง");
  return line;
}

/** หน้า /link ใช้ดูว่าผ่านขั้น LINE แล้วหรือยัง */
export const getLinkStatus: RequestHandler = (req, res) => {
  const line = lineLink.verify(req.cookies[lineLink.name]);
  res.json({
    available: lineLoginEnabled(),
    line: line ? { name: line.name, picture: line.picture } : null,
  });
};

/** ตอบเหมือนกันทั้งกรณีมีและไม่มีผู้ป่วย · คนที่ไม่ได้อยู่ต่อหน้าแพทย์จะไม่มีทางได้รหัส */
export const requestLink: RequestHandler = async (req, res) => {
  const line = linkedLine(req.cookies);
  const { hn, phone } = parseLogin(req.body);
  const account = `link:${hn}|${phone}`;
  await checkRequestLimit(account);
  const patient = await findPatientByLogin(hn, phone);
  if (patient?.disabled) throw accountDisabled();
  const { challengeId, ref, code } = await createChallenge(account, patient?.id ?? null, {
    lineUserId: line.sub,
    lineName: line.name,
    linePicture: line.picture,
  });
  // ยังไม่มีหน้าแพทย์ไว้แสดงรหัส: ตอน dev ดูจาก terminal แทน
  if (patient) devLogCode("link", hn, ref, code);
  res.json({ challengeId, ref });
};

export const verifyLink: RequestHandler = async (req, res) => {
  const line = linkedLine(req.cookies);
  const { challengeId, code } = req.body ?? {};
  if (typeof challengeId !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    throw new HttpError(400, "รหัส OTP ไม่ถูกต้อง");
  }
  const patientId = (await verifyChallenge(challengeId, code, line.sub))?.patientId;
  if (!patientId) throw new HttpError(401, "รหัสไม่ถูกต้องหรือหมดอายุ ขอรหัสจากคุณหมออีกครั้ง");
  if (await isPatientDisabled(patientId)) throw accountDisabled();
  await linkLine(patientId, line.sub);
  lineLink.clear(res);
  setSessionCookie(res, patientId);
  res.json(await getProfile(patientId));
};
