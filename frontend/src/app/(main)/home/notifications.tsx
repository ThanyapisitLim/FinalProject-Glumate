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
const EDGE = 16;
/** Gap between the bell and the bubble (the tail sits in it) */
const GAP = 12;
/** Half the width of the bubble's tail */
const TAIL = 8;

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
  const closeButton = useRef<HTMLButtonElement>(null);
  const rect = useAnchorRect(anchor);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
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

  // Right edge lines up with the bell; the tail points at its middle and the bubble grows from there.
  const right = rect ? Math.max(EDGE, window.innerWidth - rect.right) : EDGE;
  const top = rect ? rect.bottom + GAP : EDGE;
  const tailRight = rect ? rect.width / 2 - TAIL : 2 * EDGE;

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
          width: `min(420px, calc(100vw - ${right + EDGE}px))`,
          transformOrigin: `calc(100% - ${tailRight + TAIL}px) -${GAP}px`,
        }}
        className="fixed rounded-[24px] bg-surface text-left text-ink shadow-[0_18px_50px_rgba(60,20,40,0.22)]"
      >
        {/* tail */}
        <span
          aria-hidden
          style={{ right: tailRight }}
          className="absolute -top-[7px] size-4 rotate-45 rounded-[3px] bg-surface"
        />
        <div className="relative flex items-center justify-between gap-4 border-b border-divider px-5 py-3 md:px-6">
          <h2 id="notif-popup-title" className="text-[19px] font-bold md:text-[20px]">
            {t("การแจ้งเตือน")}
          </h2>
          <button
            ref={closeButton}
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
