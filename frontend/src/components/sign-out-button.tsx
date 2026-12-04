"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { signOut } from "@/lib/auth";
import { cx } from "@/lib/format";
import { FormError } from "./ui";
import { t } from "@/lib/i18n";

export function SignOutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    if (!window.confirm(t("ออกจากระบบ? ข้อความแชทที่บันทึกในเครื่องนี้จะถูกลบ"))) return;
    setBusy(true);
    setError("");
    try {
      await signOut(); // loads /login
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <FormError message={error} />
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={cx(
          "h-[52px] w-full rounded-[14px] border-[1.5px] border-line bg-surface text-[16px] font-semibold text-accent transition",
          "hover:border-accent disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/40",
        )}
      >
        {t("ออกจากระบบ")}
      </button>
    </div>
  );
}
