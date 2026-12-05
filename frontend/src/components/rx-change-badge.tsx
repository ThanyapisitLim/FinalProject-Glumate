import { cx } from "@/lib/format";
import { t } from "@/lib/i18n";
import { whenLabel, type RxChange } from "@/lib/prescription-changes";

const BADGE = "inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold";

/**
 * What the patient has to do differently for this insulin, compared with the prescription before.
 * Shown in the chat card, the meds list and the prescription details.
 */
export function RxChangeBadges({ change: c, className }: { change: RxChange; className?: string }) {
  const badges: { text: string; tone: string }[] = [];
  switch (c.status) {
    case "start":
      badges.push({ text: t("เริ่มยา"), tone: "bg-low-bg text-low" });
      break;
    case "new":
      badges.push({ text: t("ยาใหม่"), tone: "bg-low-bg text-low" });
      break;
    case "same":
      badges.push({ text: t("เหมือนเดิม"), tone: "bg-tint-2 text-muted" });
      break;
    case "stopped":
      badges.push({ text: t("หยุดยานี้"), tone: "bg-missed-bg text-missed" });
      break;
    case "changed":
      if (c.fromDose !== undefined) {
        badges.push({
          text: t("เปลี่ยนขนาด {from} → {to} ยูนิต", { from: c.fromDose, to: c.item.doseUnits }),
          tone: "bg-high-bg text-high",
        });
      }
      if (c.fromTime !== undefined) {
        badges.push({
          text: t("เปลี่ยนเวลา {from} → {to}", { from: whenLabel(c.fromTime), to: whenLabel(c.item.injectTime) }),
          tone: "bg-pre-bg text-pre",
        });
      }
      break;
  }
  return (
    <span className={cx("flex flex-wrap gap-1.5", className)}>
      {badges.map((b) => (
        <span key={b.text} className={cx(BADGE, b.tone)}>
          {b.text}
        </span>
      ))}
    </span>
  );
}
