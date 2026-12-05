import { cx } from "@/lib/format";
import { glucoseStatus, type GlucoseStatus, type Threshold } from "@/lib/glucose";

const TONE: Record<GlucoseStatus, { text: string; chip: string; label: string }> = {
  ok: { text: "text-ok", chip: "bg-ok-bg text-ok", label: "✓ อยู่ในเป้า" },
  high: { text: "text-high", chip: "bg-high-bg text-high", label: "↑ สูงกว่าเป้า" },
  low: { text: "text-low", chip: "bg-low-bg text-low", label: "↓ ต่ำกว่าเป้า" },
};

/**
 * An average glucose value coloured against the target shown next to it, with the words spelled out
 * (never colour alone, handoff §2).
 */
export function AvgValue({
  avg,
  threshold,
  count,
  size = "lg",
}: {
  avg: number | null;
  threshold: Threshold;
  count: number;
  size?: "lg" | "md";
}) {
  if (avg === null) {
    return <p className={cx("font-bold text-muted", size === "lg" ? "text-[34px]" : "text-[24px]")}>–</p>;
  }
  const tone = TONE[glucoseStatus(avg, threshold)];
  return (
    <div className={cx("flex flex-wrap items-baseline gap-x-3 gap-y-1", size === "md" && "justify-end")}>
      <p className={cx("leading-tight font-bold tabular-nums", tone.text, size === "lg" ? "text-[34px]" : "text-[24px]")}>
        {avg}
      </p>
      <span className={cx("rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap", tone.chip)}>{tone.label}</span>
      <span className="text-[13px] text-muted">จาก {count} ค่า</span>
    </div>
  );
}
