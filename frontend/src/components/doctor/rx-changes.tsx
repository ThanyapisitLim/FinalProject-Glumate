import type { RxChange } from "@/lib/doctor/derive";
import { cx } from "@/lib/format";
import { whenLabel } from "@/lib/prescription-changes";


const CHIP = "inline-flex items-center rounded-full px-2.5 py-0.5 font-bold whitespace-nowrap";

/** The status chips of one insulin: what changed compared with the prescription before. */
export function ChangeChips({ change: c, small }: { change: RxChange; small?: boolean }) {
  const size = small ? "text-[12px]" : "text-[13px]";
  switch (c.status) {
    case "start":
      return <span className={cx(CHIP, size, "bg-low-bg text-low")}>เริ่มยา</span>;
    case "new":
      return <span className={cx(CHIP, size, "bg-low-bg text-low")}>เพิ่มยาใหม่</span>;
    case "same":
      return <span className={cx(CHIP, size, "bg-tint-2 text-on-primary")}>คงเดิม</span>;
    case "stopped":
      return <span className={cx(CHIP, size, "bg-missed-bg text-missed")}>หยุดยา</span>;
    case "changed":
      return (
        <>
          {c.fromDose !== undefined ? (
            <span className={cx(CHIP, size, "bg-high-bg text-high")}>
              ปรับขนาด {c.fromDose} → {c.item.doseUnits} ยูนิต
            </span>
          ) : null}
          {c.fromTime !== undefined ? (
            <span className={cx(CHIP, size, "bg-pre-bg text-pre")}>
              เปลี่ยนเวลา {whenLabel(c.fromTime)} → {whenLabel(c.item.injectTime)}
            </span>
          ) : null}
        </>
      );
  }
}

/** Every insulin of a prescription with its status; stopped ones are crossed out at the end. */
export function RxChangeList({ changes, small }: { changes: RxChange[]; small?: boolean }) {
  return (
    <ul className={cx("divide-y divide-divider", small ? "text-[14px]" : "text-[16px]")}>
      {changes.map((c, i) => {
        const stopped = c.status === "stopped";
        return (
          <li key={`${c.status}-${c.item.insulin}-${c.item.injectTime}-${i}`} className={cx("flex flex-wrap items-center gap-x-3 gap-y-1.5", small ? "py-2" : "py-3")}>
            <span className={cx("min-w-0 flex-1", stopped && "text-muted")}>
              <span className={cx("font-bold", stopped ? "line-through" : "text-ink")}>{c.item.insulin}</span>{" "}
              <span className={cx(stopped ? "line-through" : "font-bold text-accent")}>{c.item.doseUnits} ยูนิต</span>
              <span className="text-muted"> · {c.item.injectTime}</span>
            </span>
            <span className="flex flex-wrap gap-1.5">
              <ChangeChips change={c} small={small} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Legend for the colours above. */
export function ChangeLegend() {
  const items = [
    ["bg-low-bg", "เริ่มยา / เพิ่มยาใหม่"],
    ["bg-high-bg", "ปรับขนาดยา"],
    ["bg-pre-bg", "เปลี่ยนเวลาฉีด"],
    ["bg-tint-2", "คงเดิม"],
    ["bg-missed-bg", "หยุดยา"],
  ];
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-body">
      {items.map(([c, l]) => (
        <li key={l} className="flex items-center gap-2">
          <span className={cx("size-5 rounded-[6px]", c)} />
          {l}
        </li>
      ))}
    </ul>
  );
}
