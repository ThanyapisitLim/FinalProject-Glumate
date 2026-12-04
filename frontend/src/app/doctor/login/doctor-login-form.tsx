"use client";

import { useState } from "react";
import { Logo } from "@/components/logo";
import { FormError, Label, TextInput, primaryButtonClass } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { doctorLogin } from "@/lib/doctor-api";

export function DoctorLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !email.trim() || !password) return;
    setBusy(true);
    setError("");
    try {
      await doctorLogin(email.trim(), password);
      window.location.replace("/doctor");
    } catch (err) {
      setError(errorMessage(err));
      setPassword("");
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-[420px] rounded-[28px] bg-surface p-6 shadow-[0_16px_48px_rgba(120,40,80,0.10)] md:p-10"
    >
      <Logo size={56} />
      <h1 className="mt-5 text-[26px] font-bold text-ink">เข้าสู่ระบบแพทย์</h1>
      <p className="mt-1 text-[15px] text-muted">Glumate Dashboard</p>
      <div className="mt-8 space-y-5">
        <div>
          <Label htmlFor="email">อีเมล</Label>
          <TextInput
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-[52px]"
          />
        </div>
        <div>
          <Label htmlFor="password">รหัสผ่าน</Label>
          <TextInput
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-[52px]"
          />
        </div>
      </div>
      <div className="mt-8">
        <FormError message={error} />
        <button type="submit" disabled={busy || !email.trim() || !password} className={primaryButtonClass}>
          {busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
        </button>
      </div>
    </form>
  );
}
