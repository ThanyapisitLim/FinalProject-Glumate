"use client";

import { useFlash } from "@/lib/flash";
import { cx } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Slides up above the tab bar after saving or deleting a glucose value, with a check that draws itself. */
export function SaveToast() {
  const flash = useFlash();
  if (!flash) return null;
  const saved = flash.kind === "saved";
  return (
    <div
      key={flash.at}
      role="status"
      className={cx(
        "fixed bottom-[calc(96px+env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-full py-2.5 pr-5 pl-2.5 text-[16px] font-bold whitespace-nowrap text-white shadow-[0_10px_30px_rgba(60,20,40,0.18)] md:bottom-[calc(116px+env(safe-area-inset-bottom))] lg:bottom-8 lg:left-[calc(50%+124px)] land:bottom-4",
        saved ? "bg-ok" : "bg-ink",
        flash.leaving ? "animate-toast-out" : "animate-toast-in",
      )}
    >
      <span className="grid size-8 place-items-center rounded-full bg-white/20">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d={saved ? "m5 12.5 4.5 4.5L19 7.5" : "M6 12h12"}
            pathLength={1}
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={1}
            className="animate-draw"
            style={{ animationDelay: "180ms" }}
          />
        </svg>
      </span>
      {saved ? t("บันทึกค่าแล้ว") : t("ลบค่าแล้ว")}
    </div>
  );
}
