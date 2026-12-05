/**
 * Google Sign-In สำหรับ dashboard แพทย์ (OpenID Connect, authorization code + PKCE)
 * เข้าได้เฉพาะอีเมล Google ที่ตรงกับ doctors.email (ผู้ดูแลระบบตั้งให้) · ไม่สร้างบัญชีแพทย์ใหม่เอง
 * https://developers.google.com/identity/openid-connect/openid-connect
 */
import { createHash, randomBytes } from "node:crypto";

// เปลี่ยนได้เพื่อทดสอบกับ server จำลอง
const AUTH_URL = process.env.GOOGLE_AUTH_URL ?? "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token";
const TOKENINFO_URL = process.env.GOOGLE_TOKENINFO_URL ?? "https://oauth2.googleapis.com/tokeninfo";

const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
const redirectUri = process.env.GOOGLE_REDIRECT_URI ?? "";

export const googleLoginEnabled = () => !!(clientId && clientSecret && redirectUri);

const ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

const random = () => randomBytes(32).toString("base64url");

/** state กัน CSRF, nonce กันใช้ ID token ซ้ำ, PKCE กันคนดักได้ code ไปแลก token */
export function startGoogleLogin() {
  const state = random();
  const nonce = random();
  const verifier = random();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    // ให้เลือกบัญชีทุกครั้ง เครื่องในคลินิกอาจมีหลายบัญชี
    prompt: "select_account",
  });
  return { state, nonce, verifier, url: `${AUTH_URL}?${params}` };
}

export type GoogleProfile = { email: string; name: string; picture: string | null };

/**
 * แลก code เป็น ID token แล้วให้ Google ตรวจลายเซ็นและวันหมดอายุ (tokeninfo)
 * จากนั้นตรวจ audience, issuer, nonce และว่าอีเมลยืนยันแล้ว
 */
export async function finishGoogleLogin(code: string, verifier: string, nonce: string): Promise<GoogleProfile> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Google token ${res.status}`);
  const token = (await res.json()) as { id_token?: unknown };
  if (typeof token.id_token !== "string") throw new Error("Google token response has no id_token");

  const info = await fetch(`${TOKENINFO_URL}?${new URLSearchParams({ id_token: token.id_token })}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!info.ok) throw new Error(`Google tokeninfo ${info.status}`);
  const claims = (await info.json()) as Record<string, unknown>;

  if (claims.aud !== clientId) throw new Error("Google ID token is for another client");
  if (typeof claims.iss !== "string" || !ISSUERS.has(claims.iss)) throw new Error("Google ID token has a wrong issuer");
  if (claims.nonce !== nonce) throw new Error("Google ID token nonce does not match");
  // tokeninfo ส่ง boolean เป็น string
  if (claims.email_verified !== true && claims.email_verified !== "true") throw new Error("Google email is not verified");
  if (typeof claims.email !== "string" || !claims.email) throw new Error("Google ID token has no email");

  return {
    email: claims.email.toLowerCase(),
    name: typeof claims.name === "string" ? claims.name : "",
    picture: typeof claims.picture === "string" ? claims.picture : null,
  };
}
