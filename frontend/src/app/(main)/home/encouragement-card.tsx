"use client";

import { MotionConfig, animate, motion, useMotionValue, useTransform, type Transition } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { ChatIcon, ChevronRightIcon } from "@/components/icons";
import type { Encouragement, EncouragementKind } from "@/lib/encouragement";
import { cx, toIsoDate } from "@/lib/format";
import { MEAL_LABEL } from "@/lib/glucose";
import { t } from "@/lib/i18n";
import { KEYS } from "@/lib/storage";

/** Mascot pose for each message: transparent stickers in public/mascot/, cut from one GIF (3 frames each). */
const MASCOT: Record<EncouragementKind, "meter" | "cheer" | "water"> = {
  record: "meter",
  great: "cheer",
  good: "meter",
  care: "water",
};

/** Soft card colour, the edge that keeps it apart from the pink page, and the colour of the big number. */
const TONE: Record<EncouragementKind, { card: string; stat: string }> = {
  record: { card: "bg-tint-3 ring-accent/10", stat: "text-accent" },
  great: { card: "bg-ok-bg ring-ok/10", stat: "text-ok" },
  good: { card: "bg-notice-bg ring-notice/10", stat: "text-notice" },
  care: { card: "bg-low-bg ring-low/10", stat: "text-low" },
};

/** The big number beside the mascot: how much was recorded while that is the point, else % in range. */
function statOf(e: Encouragement): { value: number; suffix: string; label: string } | null {
  if (e.kind === "record") {
    if (e.count === 0) return null;
    return e.due > 0
      ? { value: e.recorded, suffix: `/${e.due}`, label: t("มื้อที่บันทึก 7 วัน") }
      : { value: e.count, suffix: "", label: t("ค่าที่บันทึก") };
  }
  return e.pct === null ? null : { value: e.pct, suffix: "%", label: t("ในเกณฑ์ 7 วัน") };
}

const CONFETTI_COLORS = ["#f7a8c2", "#f48fb1", "#b8456f", "#ffd36e", "#8fd9b6", "#ffffff"];

/** The mascot springs up out of the card, a little later than the card itself. */
const SPRING: Transition = { type: "spring", stiffness: 380, damping: 22, mass: 0.8 };

function message(e: Encouragement): { title: string; body: string; tip?: string; chat?: boolean } {
  const tally = { ok: e.inRange, n: e.count };
  const tip = e.highMeal
    ? t("มื้อ{meal}มักสูงกว่าเกณฑ์ ลองสังเกตอาหารมื้อนั้นดูนะคะ", { meal: MEAL_LABEL[e.highMeal] })
    : undefined;
  switch (e.kind) {
    case "record":
      return {
        title: t("มาบันทึกค่าน้ำตาลกันนะคะ"),
        body:
          e.count === 0
            ? t("ทุกค่าที่บันทึกช่วยให้คุณหมอดูแลคุณและลูกน้อยได้ดีขึ้น")
            : e.recorded < e.due
              ? t("7 วันนี้บันทึกไป {recorded} จาก {due} มื้อ ยิ่งครบ คุณหมอยิ่งปรับการดูแลได้ตรงขึ้น", {
                  recorded: e.recorded,
                  due: e.due,
                })
              : t("บันทึกต่อเนื่องอีกไม่กี่วัน จะเห็นภาพรวมน้ำตาลของคุณชัดขึ้น"),
      };
    case "great":
      return {
        title: t("ยอดเยี่ยมมากค่ะ!"),
        body: e.todayInRange
          ? t("วันนี้อยู่ในเกณฑ์ครบทุกมื้อ ดูแลตัวเองและลูกน้อยได้ดีมาก")
          : t("7 วันที่ผ่านมา ค่าอยู่ในเกณฑ์ {ok} จาก {n} ครั้ง คุมน้ำตาลได้ดีมาก", tally),
      };
    case "good":
      return {
        title: t("ทำได้ดีแล้วค่ะ"),
        body: e.improved
          ? t("ค่าในเกณฑ์เพิ่มจาก {prev}% เป็น {pct}% สิ่งที่ทำอยู่ได้ผล ทำต่อไปนะคะ", {
              prev: e.prevPct ?? 0,
              pct: e.pct ?? 0,
            })
          : t("7 วันที่ผ่านมา ค่าอยู่ในเกณฑ์ {ok} จาก {n} ครั้ง", tally),
        tip,
      };
    case "care":
      return e.low
        ? {
            title: t("ช่วงนี้มีค่าต่ำกว่าเกณฑ์"),
            body: t("ถ้ามีอาการใจสั่น เหงื่อออก หรือหน้ามืด ให้ทำตามที่คุณหมอแนะนำ และเล่าให้คุณหมอฟังได้เลยนะคะ"),
            chat: true,
          }
        : {
            title: t("ค่อย ๆ ปรับไปด้วยกันนะคะ"),
            body: t("ช่วงนี้ค่าสูงกว่าเกณฑ์บ่อย ไม่ต้องกังวลมาก ทุกค่าที่บันทึกช่วยให้คุณหมอปรับการรักษาได้ตรงขึ้น"),
            tip,
            chat: true,
          };
  }
}

/**
 * The hero of the home page: a big mascot standing on the card and popping out over the pink header,
 * the week's key number beside it, then the message.
 */
export function EncouragementCard({ data }: { data: Encouragement }) {
  const pose = MASCOT[data.kind];
  const tone = TONE[data.kind];
  const m = message(data);
  const stat = statOf(data);
  const mascot = useRef<HTMLDivElement>(null);
  useCelebrate(data.kind === "great", mascot);

  return (
    // Animations follow the device's "reduce motion" setting.
    <MotionConfig reducedMotion="user">
      <motion.section
        aria-label={t("กำลังใจ")}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.05 }}
        className={cx("relative rounded-[30px] shadow-card ring-1 md:rounded-[36px]", tone.card)}
      >
        {/* Soft bubbles in the background, kept inside the card. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <span className="absolute -right-16 -bottom-24 size-64 rounded-full bg-white/45 md:size-80" />
          <span className="absolute top-24 -left-10 size-28 rounded-full bg-white/35 md:size-36" />
          <span className="absolute top-8 right-[52%] size-6 rounded-full bg-white/60 md:size-8" />
        </div>

        {/* Decorative: the message says it all. Pops out over the top edge; a still frame when motion is off. */}
        <motion.div
          ref={mascot}
          aria-hidden
          initial={{ opacity: 0, y: 48, scale: 0.6, rotate: -8 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          transition={{ ...SPRING, delay: 0.25 }}
          className="pointer-events-none absolute -top-[76px] -right-2 size-[212px] origin-bottom md:-top-[104px] md:right-2 md:size-[288px]"
        >
          <motion.div
            animate={{ y: [0, -8, 0], rotate: [0, 1.5, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="size-full"
          >
            <picture>
              <source srcSet={`/mascot/${pose}-still.webp`} media="(prefers-reduced-motion: reduce)" />
              <img
                src={`/mascot/${pose}.webp`}
                alt=""
                width={288}
                height={288}
                className="size-full drop-shadow-[0_14px_18px_rgba(61,26,43,0.18)]"
              />
            </picture>
          </motion.div>
        </motion.div>

        <div className="relative p-5 md:p-8">
          {/* Beside the mascot: a label and the week's number. Tall enough that the text below clears her. */}
          <div className="flex min-h-[116px] flex-col items-start justify-center pr-[200px] md:min-h-[164px] md:pr-[300px]">
            <span className="rounded-full bg-white/75 px-3 py-1 text-[13px] font-semibold text-ink md:text-[15px]">
              {t("กำลังใจวันนี้")}
            </span>
            {stat ? (
              <>
                <p className={cx("mt-2 text-[48px] leading-none font-bold md:text-[68px]", tone.stat)}>
                  <CountUp to={stat.value} />
                  <span className="text-[26px] md:text-[36px]">{stat.suffix}</span>
                </p>
                <p className="mt-1.5 text-[14px] text-body md:text-[16px]">{stat.label}</p>
              </>
            ) : null}
          </div>

          <h2 className="mt-3 text-[24px] leading-snug font-bold text-ink md:mt-4 md:text-[30px]">{m.title}</h2>
          <p className="mt-1.5 text-[16px] leading-relaxed text-body md:text-[18px]">{m.body}</p>
          {m.tip ? (
            <p className="mt-3.5 rounded-2xl bg-white/70 px-4 py-3 text-[15px] text-body md:text-[16px]">💡 {m.tip}</p>
          ) : null}
          {data.streak >= 2 || m.chat ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {data.streak >= 2 ? (
                <span className="rounded-full bg-white/80 px-3.5 py-1.5 text-[14px] font-semibold text-ok md:text-[15px]">
                  {t("บันทึกครบติดต่อกัน {n} วัน", { n: data.streak })}
                </span>
              ) : null}
              {m.chat ? (
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-accent shadow-card transition hover:brightness-[0.97] focus-visible:ring-[3px] focus-visible:ring-accent/30 focus-visible:outline-none md:text-[15px]"
                >
                  <ChatIcon size={17} />
                  {t("คุยกับคุณหมอ")}
                  <ChevronRightIcon size={17} />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </motion.section>
    </MotionConfig>
  );
}

/** Counts up to `to` once the card is in; jumps straight there with "reduce motion" on. */
function CountUp({ to }: { to: number }) {
  const value = useMotionValue(0);
  const text = useTransform(value, (v) => String(Math.round(v)));
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      value.set(to);
      return;
    }
    const run = animate(value, to, { duration: 1.1, ease: [0.2, 0.8, 0.2, 1], delay: 0.45 });
    return () => run.stop();
  }, [to, value]);
  return <motion.span>{text}</motion.span>;
}

/** Confetti from the mascot, at most once a day, never with "reduce motion" on. */
function useCelebrate(on: boolean, from: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const today = toIsoDate(new Date());
    if (!on || localStorage.getItem(KEYS.cheered) === today) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    // Wait for the mascot to land before the burst.
    const timer = setTimeout(async () => {
      const { default: confetti } = await import("canvas-confetti");
      const box = from.current?.getBoundingClientRect();
      if (cancelled || !box) return;
      localStorage.setItem(KEYS.cheered, today);
      const origin = {
        x: (box.left + box.width / 2) / innerWidth,
        y: (box.top + box.height / 3) / innerHeight,
      };
      const shot = { origin, colors: CONFETTI_COLORS, disableForReducedMotion: true, zIndex: 40, scalar: 0.9 };
      confetti({ ...shot, particleCount: 70, spread: 70, startVelocity: 32 });
      confetti({ ...shot, particleCount: 30, spread: 120, startVelocity: 22, shapes: ["star"], scalar: 1.1 });
    }, 700);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [on, from]);
}
