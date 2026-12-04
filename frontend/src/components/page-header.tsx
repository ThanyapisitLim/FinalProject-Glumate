import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/format";
import { ChevronLeftIcon } from "./icons";
import { t } from "@/lib/i18n";

/** White title bar used by full-screen task pages and list screens. */
export function PageHeader({
  title,
  subtitle,
  backHref,
  action,
  width = "max-w-[680px] lg:max-w-[1040px]",
  sticky = false,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  backHref?: string;
  action?: ReactNode;
  /** max-width classes for the inner row, to line up with the page content */
  width?: string;
  sticky?: boolean;
  children?: ReactNode;
}) {
  return (
    <header
      className={cx(
        "border-b border-divider bg-surface px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-4 md:px-8 md:pt-[calc(28px+env(safe-area-inset-top))] md:pb-5",
        sticky && "sticky top-0 z-10",
      )}
    >
      <div className={cx("mx-auto w-full", width)}>
        <div className="flex min-h-11 items-center gap-1">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={t("ย้อนกลับ")}
              className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-tint-1"
            >
              <ChevronLeftIcon size={24} strokeWidth={2.2} />
            </Link>
          ) : null}
          <h1 className="min-w-0 flex-1 truncate text-[24px] font-bold text-ink md:text-[28px]">{title}</h1>
          {action}
        </div>
        {subtitle ? <div className="mt-1 text-[15px] text-muted">{subtitle}</div> : null}
        {children}
      </div>
    </header>
  );
}
