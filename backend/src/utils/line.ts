/**
 * LINE Login (ผูกบัญชีที่คลินิก) และ Messaging API (ส่ง OTP เข้า LINE)
 * Login channel กับ LINE Official Account ต้องอยู่ใต้ provider เดียวกัน ไม่อย่างนั้น user id จะไม่ตรงกัน
 * https://developers.line.biz/en/docs/line-login/integrate-line-login/
 */
import { createHash, randomBytes } from "node:crypto";

// เปลี่ยนได้เพื่อทดสอบกับ server จำลอง
const AUTH_URL = process.env.LINE_AUTH_URL ?? "https://access.line.me";
const API_URL = process.env.LINE_API_URL ?? "https://api.line.me";

const channelId = process.env.LINE_LOGIN_CHANNEL_ID ?? "";
const channelSecret = process.env.LINE_LOGIN_CHANNEL_SECRET ?? "";
const redirectUri = process.env.LINE_LOGIN_REDIRECT_URI ?? "";
const messagingToken = process.env.LINE_MESSAGING_ACCESS_TOKEN ?? "";

export const lineLoginEnabled = () => !!(channelId && channelSecret && redirectUri);
export const lineMessagingEnabled = () => !!messagingToken;

const random = () => randomBytes(32).toString("base64url");

/** state กัน CSRF, nonce กันใช้ ID token ซ้ำ, PKCE กันคนดักได้ code ไปแลก token */
export function startLogin() {
  const state = random();
  const nonce = random();
  const verifier = random();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: channelId,
    redirect_uri: redirectUri,
    state,
    scope: "profile openid",
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    // ชวนเพิ่ม LINE OA เป็นเพื่อนในหน้าเดียวกัน ไม่อย่างนั้นส่ง OTP เข้า LINE ไม่ได้
    bot_prompt: "aggressive",
  });
  return { state, nonce, verifier, url: `${AUTH_URL}/oauth2/v2.1/authorize?${params}` };
}

export type LineProfile = { userId: string; name: string; picture: string | null };

async function post(path: string, body: Record<string, string>) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`LINE ${path} ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

/** แลก code เป็น ID token แล้วให้ LINE ตรวจลายเซ็น, nonce, audience และวันหมดอายุ */
export async function finishLogin(code: string, verifier: string, nonce: string): Promise<LineProfile> {
  const token = await post("/oauth2/v2.1/token", {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: channelId,
    client_secret: channelSecret,
    code_verifier: verifier,
  });
  if (typeof token.id_token !== "string") throw new Error("LINE token response has no id_token");
  const claims = await post("/oauth2/v2.1/verify", { id_token: token.id_token, client_id: channelId, nonce });
  if (typeof claims.sub !== "string" || !claims.sub) throw new Error("LINE ID token has no subject");
  return {
    userId: claims.sub,
    name: typeof claims.name === "string" ? claims.name : "",
    picture: typeof claims.picture === "string" ? claims.picture : null,
  };
}

/** ส่งข้อความหาผู้ใช้ที่เพิ่ม LINE OA เป็นเพื่อนแล้ว · นับโควตาข้อความ push ของ OA */
export async function pushText(userId: string, text: string) {
  const res = await fetch(`${API_URL}/v2/bot/message/push`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${messagingToken}` },
    body: JSON.stringify({ to: userId, messages: [{ type: "text", text }] }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`LINE push ${res.status}`);
}

/**
 * ชื่อและรูป LINE ปัจจุบัน (ไม่นับโควตาข้อความ) · ได้เฉพาะผู้ใช้ที่เป็นเพื่อนกับ LINE OA
 * null = ดึงไม่ได้ เช่น บล็อก OA ไปแล้ว หรือยังไม่ได้ตั้ง token
 */
export async function getLineProfile(userId: string): Promise<{ name: string; picture: string | null } | null> {
  if (!messagingToken) return null;
  const res = await fetch(`${API_URL}/v2/bot/profile/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${messagingToken}` },
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) return null;
  const p = (await res.json()) as { displayName?: unknown; pictureUrl?: unknown };
  return {
    name: typeof p.displayName === "string" ? p.displayName : "",
    picture: typeof p.pictureUrl === "string" ? p.pictureUrl : null,
  };
}
