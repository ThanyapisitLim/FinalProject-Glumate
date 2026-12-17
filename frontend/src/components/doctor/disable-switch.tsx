"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { setPatientDisabled } from "@/lib/doctor/data";
import { cx } from "@/lib/format";

/** On = in use; off = the doctor disabled this patient (saved as patients.disabled = true). */
export function DisableSwitch({ patient: p }: { patient: { id: string; hn: string; disabled: boolean } }) {
  const [saving, setSaving] = useState(false);
  const active = !p.disabled;
  const toggle = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await setPatientDisabled(p.id, active);
    } catch (err) {
      window.alert(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`ใช้งาน HN ${p.hn}`}
      disabled={saving}
      onClick={toggle}
      className="inline-flex items-center gap-2 rounded-full py-1 pr-2 text-[14px] font-bold whitespace-nowrap focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={cx(
          "relative inline-block h-6 w-11 shrink-0 rounded-full transition",
          active ? "bg-primary" : "bg-line",
        )}
      >
        <span
          className={cx(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform",
            active && "translate-x-5",
          )}
        />
      </span>
      <span className={active ? "text-ink" : "text-muted"}>{active ? "ใช้งาน" : "ปิดใช้งาน"}</span>
    </button>
  );
}
