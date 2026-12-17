"use client";

import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, stagger, type Transition, type Variants } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { BellIcon, ChevronRightIcon, CloseIcon } from "@/components/icons";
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

/** Bubble and dots: a hairline edge so white reads on the pink header, and a soft layered shadow. */
const SURFACE = "ring-1 ring-[#f0dce5] shadow-[0_1px_2px_rgba(61,26,43,0.06),0_12px_36px_rgba(61,26,43,0.16)]";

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
        <BellIcon size={22} />
        {/* Hidden while open: the bubble header shows the count */}
        <AnimatePresence>
          {count && !open ? (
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
          {open ? (
            <NotificationsPopup key="notifications" items={items} count={count} anchor={bell} onClose={close} />
          ) : null}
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
/**
 * Thought-bubble dots between the bell and the bubble (like 💭), smallest at the bell.
 * `x`: left of the bell's middle · `y`: bottom edge above the bubble's top edge.
 */
const DOTS = [
  { size: 4, x: 2, y: 33 },
  { size: 7, x: 8, y: 19.5 },
  { size: 11, x: 22, y: 6.5 },
] as const;
/** Gap between the bell and the bubble: room for the dots, which curve down from the bell and sweep left */
const GAP = 42;

// Dots pop out of the bell one by one, then the bubble; closing runs the other way.
const dot: Variants = {
  hidden: { opacity: 0, scale: 0 },
  shown: (i: number) => ({ opacity: 1, scale: 1, transition: { ...SPRING, delay: i * 0.06 } }),
  gone: (i: number) => ({ opacity: 0, scale: 0, transition: { duration: 0.12, delay: 0.1 + (DOTS.length - 1 - i) * 0.04 } }),
};
const bubble: Variants = {
  hidden: { opacity: 0, scale: 0.2 },
  shown: { opacity: 1, scale: 1, transition: { ...SPRING, delay: DOTS.length * 0.06 } },
  gone: { opacity: 0, scale: 0.3, transition: { duration: 0.16, ease: "easeIn" } },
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
 * A thought bubble under the bell, portaled to <body> so nothing on the page can cover it.
 * (<dialog>.showModal() kept losing its modal state here and drew inside the header.)
 */
function NotificationsPopup({
  items,
  count,
  anchor,
  onClose,
}: {
  items: NotifItem[];
  /** unread and to-do items, as on the bell */
  count: number;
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

  // The dots trail from the middle of the bell; the bubble grows from the biggest one.
  const right = rect ? Math.max(EDGE, window.innerWidth - rect.right - OVERHANG) : EDGE;
  const top = rect ? rect.bottom + GAP : 2 * EDGE + GAP;
  const bellX = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
  const last = DOTS[DOTS.length - 1];
  const originRight = window.innerWidth - right - (bellX - last.x); // from the bubble's right edge

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-[#3d1a2b]/20 backdrop-blur-[3px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.22 }}
      // A tap outside the bubble closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/*
        A sharp copy of the bell above the dimmed page: it rings, and the dots come out of it. Tapping it closes.
        A plain div, not a button: it is hidden from screen readers, so it must never take focus (the ✕ and Esc close too).
      */}
      {rect ? (
        <motion.div
          aria-hidden
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15, delay: 0.2 } }}
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          className="fixed grid cursor-pointer place-items-center rounded-full bg-surface text-accent shadow-card"
        >
          <motion.span
            className="grid origin-[50%_10%] place-items-center"
            animate={{ rotate: [0, -16, 13, -9, 5, 0] }}
            transition={{ duration: 0.55, ease: "easeInOut" }}
          >
            <BellIcon size={22} />
          </motion.span>
        </motion.div>
      ) : null}
      {DOTS.map((d, i) => (
        <motion.span
          key={d.size}
          aria-hidden
          custom={i}
          variants={dot}
          initial="hidden"
          animate="shown"
          exit="gone"
          style={{ width: d.size, height: d.size, left: bellX - d.x - d.size / 2, top: top - d.y - d.size }}
          className={cx("fixed rounded-full bg-surface", SURFACE)}
        />
      ))}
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
          width: `min(400px, calc(100vw - ${right + 16}px))`,
          transformOrigin: `calc(100% - ${originRight}px) 0px`,
        }}
        className={cx("fixed overflow-hidden rounded-[28px] bg-surface text-left text-ink outline-none", SURFACE)}
      >
        <div className="flex items-center gap-2.5 px-5 pt-4 pb-2">
          <h2 id="notif-popup-title" className="text-[19px] font-bold">
            {t("การแจ้งเตือน")}
          </h2>
          {count ? (
            <span className="rounded-full bg-tint-3 px-2.5 py-0.5 text-[13px] font-bold text-accent">
              {t("{count} ใหม่", { count })}
            </span>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label={t("ปิด")}
            className="-mr-1.5 ml-auto grid size-9 shrink-0 place-items-center rounded-full bg-tint-1 text-muted transition hover:bg-tint-2 hover:text-ink"
          >
            <CloseIcon size={18} strokeWidth={2.2} />
          </button>
        </div>
        {items.length ? (
          <motion.ul
            variants={list}
            style={{ maxHeight: `calc(100dvh - ${top + 72}px)` }}
            className="space-y-1 overflow-x-hidden overflow-y-auto px-2 pt-1 pb-2"
          >
            {items.map((n) => (
              <motion.li key={n.id} variants={row}>
                <NotificationRow n={n} onClick={onClose} />
              </motion.li>
            ))}
          </motion.ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 pt-4 pb-8 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-tint-1 text-accent">
              <BellIcon size={26} />
            </span>
            <p className="text-[15px] text-muted">{t("ยังไม่มีการแจ้งเตือน")}</p>
          </div>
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
      className={cx(
        "flex items-center gap-3.5 rounded-[20px] px-3 py-3 transition active:scale-[0.98]",
        n.unread || n.todo ? "bg-tint-1 hover:bg-tint-2" : "hover:bg-tint-1",
      )}
    >
      <span className={cx("grid size-11 shrink-0 place-items-center rounded-2xl", n.tile)}>{n.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] leading-snug font-bold text-ink">{n.title}</span>
        <span className="mt-0.5 block truncate text-[14px] text-muted">{n.subtitle}</span>
      </span>
      {n.unread ? (
        <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-label={t("ยังไม่ได้อ่าน")} />
      ) : (
        <ChevronRightIcon size={18} className="shrink-0 text-pending-line" />
      )}
    </Link>
  );
}
