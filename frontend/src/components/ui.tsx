import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/format";
import { CheckIcon } from "./icons";

export const inputClass =
  "h-12 w-full rounded-xl border-[1.5px] border-line bg-surface px-4 text-base text-ink outline-none transition placeholder:text-muted/55 focus:border-accent focus:ring-[3px] focus:ring-accent/15";

export const primaryButtonClass =
  "flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-primary text-[17px] font-bold text-on-primary transition hover:bg-primary-hover active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/40";

export function Label({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[14px] font-semibold text-ink">
      {children}
    </label>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className={message ? "mb-4 text-center text-[14px] font-semibold text-[#E0242F]" : "sr-only"}>
      {message}
    </p>
  );
}

/** Text input with an optional unit shown on the right (e.g. "สัปดาห์"). */
export function TextInput({
  suffix,
  className,
  ...props
}: ComponentProps<"input"> & { suffix?: string }) {
  if (!suffix) return <input className={cx(inputClass, className)} {...props} />;
  return (
    <div className="relative">
      <input className={cx(inputClass, "pr-16", className)} {...props} />
      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[15px] text-muted">
        {suffix}
      </span>
    </div>
  );
}

/** Read-only, auto-calculated value (age, BMI). */
export function ComputedField({
  id,
  value,
  suffix,
}: {
  id?: string;
  value: ReactNode;
  suffix?: ReactNode;
}) {
  return (
    <output
      id={id}
      className="flex h-12 w-full items-center justify-between rounded-xl bg-tint-1 px-4 text-[17px]"
    >
      <span className={value === null ? "text-muted" : "font-bold text-ink"}>{value ?? "–"}</span>
      {suffix ? <span className="text-[14px] text-muted">{suffix}</span> : null}
    </output>
  );
}

/** Selectable option used for single choice (role=radio) and multi choice (role=checkbox). */
export function ChoiceButton({
  selected,
  multi,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { selected: boolean; multi?: boolean }) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      className={cx(
        "min-h-11 rounded-xl border-[1.5px] px-4 text-[15px] transition focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/30",
        selected
          ? "border-accent bg-tint-3 font-semibold text-accent"
          : "border-line bg-surface text-body hover:border-primary",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Checkbox({
  className,
  children,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label className={cx("flex min-h-11 cursor-pointer items-center gap-3 py-1", className)}>
      <span className="relative grid size-[22px] shrink-0 place-items-center">
        <input
          type="checkbox"
          className="peer size-[22px] cursor-pointer appearance-none rounded-md border-[1.5px] border-line bg-surface transition checked:border-accent checked:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/30"
          {...props}
        />
        <CheckIcon
          size={16}
          strokeWidth={3}
          className="pointer-events-none absolute text-white opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span className="text-[14px] text-body">{children}</span>
    </label>
  );
}

/** Max content width for tabbed screens: one column on iPad portrait, wider on iPad landscape. */
export const CONTENT_WIDTH = "mx-auto w-full max-w-[680px] lg:max-w-[1040px]";

/** Segmented control (single choice). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-1 rounded-[14px] bg-tint-2 p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cx(
              "h-11 rounded-[11px] px-2 text-[15px] transition focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none md:h-12 md:text-[16px]",
              selected
                ? "bg-surface font-bold text-accent shadow-[0_2px_8px_rgba(120,40,80,0.10)]"
                : "text-body hover:text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
