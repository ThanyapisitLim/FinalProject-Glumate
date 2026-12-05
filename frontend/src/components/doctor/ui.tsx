import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/format";
import type { DiabetesType } from "@/lib/patient";
import { DIABETES_CHIP } from "@/lib/doctor/derive";

/** Dashboard content width (desktop-first). */
export const DASH_WIDTH = "mx-auto w-full max-w-[1320px] px-4 md:px-8 lg:px-10";

export const dashInput =
  "h-12 w-full rounded-xl border-[1.5px] border-line bg-surface px-4 text-[16px] text-ink outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-[3px] focus:ring-accent/15";

export const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-primary px-6 text-[16px] font-bold text-on-primary transition hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/40";

export const secondaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-line bg-surface px-6 text-[16px] font-bold text-ink transition hover:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/30";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cx("rounded-[22px] bg-surface shadow-card", className)} {...props} />;
}

export function DiabetesChip({ type, small }: { type: DiabetesType; small?: boolean }) {
  const chip = DIABETES_CHIP[type];
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full font-bold whitespace-nowrap",
        small ? "h-7 px-2.5 text-[13px]" : "h-8 px-3 text-[14px]",
        chip.className,
      )}
    >
      {chip.label}
    </span>
  );
}

export function Pill({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap", className)}>
      {children}
    </span>
  );
}

export function CountBadge({ n, className }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <span
      className={cx(
        "inline-grid h-6 min-w-6 place-items-center rounded-full bg-missed px-1.5 text-[13px] font-bold text-white",
        className,
      )}
    >
      {n}
    </span>
  );
}

const AVATAR_TONE = {
  pink: "bg-primary-surface text-on-primary",
  muted: "bg-tint-2 text-on-primary",
} as const;

export function Avatar({
  text,
  tone = "pink",
  className,
}: {
  text: string;
  tone?: keyof typeof AVATAR_TONE;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cx("grid shrink-0 place-items-center rounded-full font-bold", AVATAR_TONE[tone], className)}
    >
      {text}
    </span>
  );
}

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[28px] leading-tight font-bold text-ink md:text-[32px]">{title}</h1>
        {subtitle ? <p className="mt-2 text-[16px] text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Two- or three-way switch (sort order, filters, day/week). */
export function Toggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[14px] bg-tint-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "h-10 rounded-[11px] px-4 text-[15px] transition focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none",
            o.value === value
              ? "bg-surface font-bold text-accent shadow-[0_2px_8px_rgba(120,40,80,0.10)]"
              : "text-body hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
