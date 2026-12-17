"use client";

import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, stagger, type Transition, type Variants } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { BellIcon, CloseIcon } from "@/components/icons";
import { cx } from "@/lib/format";
import { t } from "@/lib/i18n";

export type NotifItem = {
  id: string;
  icon: ReactNode;
  tile: string;
  title: string;
  subtitle: string;
  href: string;
  unread: boolean;
  /** something the patient still has to do (a forgotten entry): counted on the bell like unread */
  todo?: boolean;
};

/** Soft spring with a small overshoot: the bubble "pops" out of the bell. */
const SPRING: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.7 };

/** Bell for the home header: the badge counts unread and to-do items, a press opens them in a speech bubble. */
export function NotificationBell({ items }: { items: NotifItem[] }) {
  const bell = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const count = items.filter((n) => n.unread || n.todo).length;

  return (
    // Animations follow the device's "reduce motion" setting.
    <MotionConfig reducedMotion="user">
      <motion.button
        ref={bell}
        type="button"
        onClick={() => setOpen(true)}
        whileTap={{ scale: 0.9 }}
        aria-label={count ? t("การแจ้งเตือน ({count} รายการใหม่)", { count }) : t("การแจ้งเตือน")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="relative grid size-[46px] shrink-0 place-items-center rounded-full bg-surface text-accent shadow-card transition-colors hover:text-accent-hover md:size-[52px]"
      >
        {/* Rings once when opened */}
        <motion.span
          className="grid origin-[50%_10%] place-items-center"
          animate={open ? { rotate: [0, -16, 13, -9, 5, 0] } : { rotate: 0 }}
          transition={{ duration: 0.55, ease: "easeInOut" }}
        >
          <BellIcon size={22} />
        </motion.span>
        <AnimatePresence>
          {count ? (
            <motion.span
              key={count}
              aria-hidden
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={SPRING}
              className="absolute -top-0.5 -right-0.5 grid h-[20px] min-w-[20px] place-items-center rounded-full bg-[#E0242F] px-1 text-[12px] leading-none font-bold text-white ring-2 ring-surface"
            >
              {count > 9 ? "9+" : count}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </motion.button>
      {createPortal(
        <AnimatePresence>
          {open ? <NotificationsPopup key="notifications" items={items} anchor={bell} onClose={close} /> : null}
        </AnimatePresence>,
        document.body,
      )}
    </MotionConfig>
  );
}

/** Where the bell is on screen; the bubble hangs from it. */
function useAnchorRect(anchor: RefObject<HTMLElement | null>) {
  const [rect, setRect] = useState(() => anchor.current?.getBoundingClientRect() ?? null);
  useEffect(() => {
    const update = () => setRect(anchor.current?.getBoundingClientRect() ?? null);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [anchor]);
  return rect;
}

/** Space kept between the bubble and the screen edges */
const EDGE = 8;
/** How far the bubble reaches past the bell's right edge, so the tail lands on its flat top edge, clear of the corner */
const OVERHANG = 8;
/** Gap between the bell and the bubble (the tail fills it) */
const GAP = 12;
/** Tail size: a soft bump with curved sides that flows into the bubble's top edge */
const TAIL_W = 30;
const TAIL_H = 11;

const bubble: Variants = {
  hidden: { opacity: 0, scale: 0.25, y: -6 },
  shown: { opacity: 1, scale: 1, y: 0, transition: SPRING },
  gone: { opacity: 0, scale: 0.4, y: -6, transition: { duration: 0.16, ease: "easeIn" } },
};

// The rows follow the bubble out one after another, sliding in from the bell's side.
const list: Variants = {
  hidden: {},
  shown: { transition: { delayChildren: stagger(0.05, { startDelay: 0.08 }) } },
};
const row: Variants = {
  hidden: { opacity: 0, x: 18 },
  shown: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 420, damping: 32 } },
};

/**
 * A speech bubble under the bell, portaled to <body> so nothing on the page can cover it.
 * (<dialog>.showModal() kept losing its modal state here and drew inside the header.)
 */
function NotificationsPopup({
  items,
  anchor,
  onClose,
}: {
  items: NotifItem[];
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const rect = useAnchorRect(anchor);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    // Focus the bubble itself (no visible ring), so keyboard and screen readers start inside it.
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    // The page behind doesn't scroll while the bubble is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [onClose]);

  // The tail points at the middle of the bell and the bubble grows from its tip.
  const right = rect ? Math.max(EDGE, window.innerWidth - rect.right - OVERHANG) : EDGE;
  const top = rect ? rect.bottom + GAP : 2 * EDGE;
  const tailCenter = rect ? window.innerWidth - right - (rect.left + rect.width / 2) : 40; // from the bubble's right edge

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-[#2A1F2D]/25 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.22 }}
      // A tap outside the bubble closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-popup-title"
        variants={bubble}
        initial="hidden"
        animate="shown"
        exit="gone"
        style={{
          top,
          right,
          width: `min(420px, calc(100vw - ${right + 16}px))`,
          transformOrigin: `calc(100% - ${tailCenter}px) -${TAIL_H}px`,
        }}
        className="fixed rounded-[24px] rounded-tr-[16px] bg-surface text-left text-ink shadow-[0_18px_50px_rgba(60,20,40,0.22)] outline-none"
      >
        {/* tail: overlaps the bubble by 1px so no seam shows */}
        <svg
          aria-hidden
          width={TAIL_W}
          height={TAIL_H}
          viewBox={`0 0 ${TAIL_W} ${TAIL_H}`}
          style={{ right: tailCenter - TAIL_W / 2, top: -TAIL_H + 1 }}
          className="absolute text-surface"
        >
          <path
            fill="currentColor"
            d={`M0 ${TAIL_H} C${TAIL_W * 0.3} ${TAIL_H} ${TAIL_W * 0.36} 1.5 ${TAIL_W / 2} 1.5 C${TAIL_W * 0.64} 1.5 ${TAIL_W * 0.7} ${TAIL_H} ${TAIL_W} ${TAIL_H} Z`}
          />
        </svg>
        <div className="relative flex items-center justify-between gap-4 border-b border-divider px-5 py-3 md:px-6">
          <h2 id="notif-popup-title" className="text-[19px] font-bold md:text-[20px]">
            {t("การแจ้งเตือน")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("ปิด")}
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-tint-1 hover:text-ink"
          >
            <CloseIcon size={22} />
          </button>
        </div>
        {items.length ? (
          <motion.ul
            variants={list}
            style={{ maxHeight: `calc(100dvh - ${top + 80}px)` }}
            className="divide-y divide-divider overflow-x-hidden overflow-y-auto rounded-b-[24px]"
          >
            {items.map((n) => (
              <motion.li key={n.id} variants={row}>
                <NotificationRow n={n} onClick={onClose} />
              </motion.li>
            ))}
          </motion.ul>
        ) : (
          <p className="px-6 py-10 text-center text-[16px] text-muted">{t("ยังไม่มีการแจ้งเตือน")}</p>
        )}
      </motion.div>
    </motion.div>
  );
}

function NotificationRow({ n, onClick }: { n: NotifItem; onClick: () => void }) {
  return (
    <Link
      href={n.href}
      onClick={onClick}
      className="flex min-h-[70px] items-center gap-4 px-4 py-3 transition hover:bg-tint-1/60 md:min-h-[82px] md:px-6"
    >
      <span
        className={cx(
          "grid size-10 shrink-0 place-items-center rounded-xl md:size-12 md:rounded-[14px]",
          n.tile,
        )}
      >
        {n.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold text-ink md:text-[17px]">
          {n.title}
        </span>
        <span className="mt-0.5 block text-[14px] text-muted md:text-[15px]">
          {n.subtitle}
        </span>
      </span>
      {n.unread ? (
        <span
          className="size-2.5 shrink-0 rounded-full bg-accent"
          aria-label={t("ยังไม่ได้อ่าน")}
        />
      ) : null}
    </Link>
  );
}
