import Link from "next/link";
import { useId, type ReactNode } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { CONTENT_WIDTH } from "@/components/ui";
import { cx } from "@/lib/format";

/** A titled group of rows on a white card. */
export function Category({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 px-1 text-[15px] font-semibold text-muted">
        {title}
      </h2>
      <div className="divide-y divide-divider overflow-hidden rounded-[22px] bg-surface shadow-card md:rounded-[24px]">
        {children}
      </div>
    </section>
  );
}

export const ROW = "flex min-h-[64px] items-center gap-4 px-4 py-3 md:px-6";

export function RowIcon({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "danger" }) {
  return (
    <span
      className={cx(
        "grid size-10 shrink-0 place-items-center rounded-xl",
        tone === "danger" ? "bg-high-bg text-high" : "bg-tint-3 text-accent",
      )}
    >
      {children}
    </span>
  );
}

function RowText({ label, description }: { label: string; description?: ReactNode }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[16px] font-bold text-ink md:text-[17px]">{label}</span>
      {description ? <span className="line-clamp-2 block text-[14px] text-muted">{description}</span> : null}
    </span>
  );
}

/** A row that opens a page, or dials / opens a link when `href` isn't an app path. */
export function MenuRow({
  href,
  icon,
  label,
  description,
  trailing,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  description?: ReactNode;
  trailing?: ReactNode;
}) {
  const className = cx(
    ROW,
    "transition hover:bg-tint-1/60 focus-visible:bg-tint-1 focus-visible:outline-none",
  );
  const body = (
    <>
      {icon}
      <RowText label={label} description={description} />
      {trailing}
      <ChevronRightIcon size={20} className="shrink-0 text-muted" />
    </>
  );
  return href.startsWith("/") ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <a href={href} className={className}>
      {body}
    </a>
  );
}

/** A row that only shows information. */
export function InfoRow({
  icon,
  label,
  description,
  trailing,
}: {
  icon: ReactNode;
  label: string;
  description?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className={ROW}>
      {icon}
      <RowText label={label} description={description} />
      {trailing}
    </div>
  );
}

/** Layout for the pages inside settings: title bar with a way back, then a readable column. */
export function SettingsPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} backHref="/settings" width="max-w-[680px]" />
      <div className={cx(CONTENT_WIDTH, "max-w-[680px] space-y-5 px-4 pt-5 pb-6 md:px-8 md:pt-7 lg:max-w-[680px]")}>
        {children}
      </div>
    </>
  );
}

/** Long-form text block for guides and policies. */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-3 rounded-[22px] bg-surface p-5 text-[16px] leading-relaxed text-body shadow-card md:rounded-[24px] md:p-6 [&_h2]:pt-2 [&_h2]:text-[18px] [&_h2]:font-bold [&_h2]:text-ink [&_h3]:font-bold [&_h3]:text-ink [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1">
      {children}
    </div>
  );
}

/** Shown on texts the hospital still has to write or approve. */
export function DraftNotice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border-[1.5px] border-dashed border-notice/50 bg-notice-bg px-4 py-3 text-[14px] text-notice">
      {children}
    </p>
  );
}
