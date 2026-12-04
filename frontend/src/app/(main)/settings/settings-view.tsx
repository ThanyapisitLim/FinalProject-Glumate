"use client";

import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import {
  BookIcon,
  ChatIcon,
  FileTextIcon,
  FlagIcon,
  GlobeIcon,
  HelpIcon,
  PhoneIcon,
  ShieldIcon,
  TrashIcon,
  UserIcon,
} from "@/components/icons";
import { LineMark } from "@/components/line-mark";
import { SignOutButton } from "@/components/sign-out-button";
import { CONTENT_WIDTH, Segmented } from "@/components/ui";
import { getMeLine } from "@/lib/api";
import { useChat } from "@/lib/chat";
import { cx, formatDateYear } from "@/lib/format";
import { t } from "@/lib/i18n";
import { currentGestationalAge } from "@/lib/patient";
import { PREFS_KEY, readPrefs, type Lang, type Prefs } from "@/lib/prefs";
import { useNow } from "@/lib/use-now";
import { useRequirePatient } from "@/lib/use-require-patient";
import { Category, InfoRow, MenuRow, RowIcon } from "./settings-ui";

type LineAccount = Awaited<ReturnType<typeof getMeLine>>;

const LANGS: { value: Lang; label: string }[] = [
  { value: "th", label: "ไทย" },
  { value: "en", label: "English" },
];

export function SettingsView() {
  use(browser("The session is loaded in the browser and kept in memory."));
  const { patient } = useRequirePatient();
  const { unread } = useChat();
  const now = new Date(useNow(60_000));
  const [prefs, setPrefs] = useState(readPrefs);
  // undefined while loading; the LINE row is decoration, so a failure just leaves it out
  const [line, setLine] = useState<LineAccount | null>();
  const name = [patient.firstName, patient.lastName].filter(Boolean).join(" ");
  const ga = currentGestationalAge(patient, now);

  // Effects re-run each time the screen is shown, so a new LINE name or picture shows up.
  useEffect(() => {
    getMeLine().then(setLine, () => setLine(null));
  }, []);

  function save(next: Prefs) {
    if (next.lang === prefs.lang) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      return; // storage blocked: the reload would come back in the old language
    }
    setPrefs(next);
    // Text is fixed when the page loads (lib/i18n.ts).
    window.location.reload();
  }

  return (
    <>
      <header className="rounded-b-[28px] bg-primary-surface pt-[calc(28px+env(safe-area-inset-top))] pb-7 md:rounded-b-[36px] md:pt-[calc(40px+env(safe-area-inset-top))] md:pb-9">
        <div
          className={cx(CONTENT_WIDTH, "flex items-center gap-4 px-5 md:px-8")}
        >
          {line?.picture ? (
            // eslint-disable-next-line @next/next/no-img-element -- LINE profile picture
            <img
              src={line.picture}
              alt=""
              className="size-[64px] shrink-0 rounded-full bg-surface object-cover shadow-card ring-[3px] ring-surface"
            />
          ) : (
            <span className="grid size-[64px] shrink-0 place-items-center rounded-full bg-surface text-accent shadow-card">
              <UserIcon size={30} />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-bold text-on-primary md:text-[26px]">
              {name || t("ตั้งค่า")}
            </h1>
            <p className="truncate text-[15px] text-on-primary/80">
              HN {patient.hn}
            </p>
            {ga ? (
              <p className="mt-1.5 inline-block rounded-full bg-surface/70 px-3 py-0.5 text-[13px] font-semibold text-on-primary">
                {t("ครรภ์ {w} สัปดาห์ {d} วัน", { w: ga.weeks, d: ga.days })}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <div
        className={cx(
          CONTENT_WIDTH,
          "space-y-6 px-4 pt-5 pb-2 md:px-8 md:pt-7",
        )}
      >
        {/* Two columns on iPad landscape and desktop, so rows don't stretch across the whole screen */}
        <div className="space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
          <Category title={t("การดูแล")}>
            <MenuRow
              href="/chat"
              icon={
                <RowIcon>
                  <ChatIcon size={22} />
                </RowIcon>
              }
              label={t("คุยกับคุณหมอ")}
              description={t("ส่งคำถามและรูป คุณหมอตอบในเวลาทำการ")}
              trailing={
                unread ? (
                  <span
                    className="size-2.5 shrink-0 rounded-full bg-accent"
                    role="img"
                    aria-label={t("มีข้อความใหม่")}
                  />
                ) : null
              }
            />
            <MenuRow
              href="/settings/emergency"
              icon={
                <RowIcon tone="danger">
                  <PhoneIcon size={21} />
                </RowIcon>
              }
              label={t("ติดต่อฉุกเฉิน")}
              description={t("โทร 1669 และอาการที่ต้องไปโรงพยาบาล")}
            />
          </Category>

          <Category title={t("บัญชี")}>
            <MenuRow
              href="/register"
              icon={
                <RowIcon>
                  <UserIcon size={22} />
                </RowIcon>
              }
              label={t("แก้ไขข้อมูลผู้ใช้งาน")}
              description={t("ข้อมูลการตั้งครรภ์และเบาหวาน")}
            />
            {line ? (
              <InfoRow
                icon={
                  line.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element -- LINE profile picture
                    <img
                      src={line.picture}
                      alt=""
                      className="size-10 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <LineMark className="size-10 rounded-xl text-[12px]" />
                  )
                }
                label={line.linked ? line.name || "LINE" : "LINE"}
                description={
                  line.linked
                    ? t("รับรหัสเข้าสู่ระบบทาง LINE นี้")
                    : t("เชื่อม LINE ได้ที่คลินิก")
                }
                trailing={
                  line.linked ? (
                    <span className="shrink-0 rounded-full bg-ok-bg px-3 py-1 text-[13px] font-semibold text-ok">
                      {t("เชื่อมแล้ว")}
                    </span>
                  ) : (
                    <span className="shrink-0 text-[13px] text-muted">
                      {t("ยังไม่ได้เชื่อม")}
                    </span>
                  )
                }
              />
            ) : null}
          </Category>

          <Category title={t("การแสดงผล")}>
            <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4 md:px-6">
              <div className="flex items-center gap-4 md:flex-1">
                <RowIcon>
                  <GlobeIcon size={21} />
                </RowIcon>
                <p className="text-[16px] font-bold text-ink md:text-[17px]">
                  {t("ภาษา")}
                </p>
              </div>
              <div className="md:w-[300px]">
                <Segmented
                  label={t("ภาษา")}
                  options={LANGS}
                  value={prefs.lang}
                  onChange={(lang) => save({ ...prefs, lang })}
                />
              </div>
            </div>
          </Category>

          <Category title={t("ช่วยเหลือ")}>
            <MenuRow
              href="/settings/guide"
              icon={
                <RowIcon>
                  <BookIcon size={21} />
                </RowIcon>
              }
              label={t("คู่มือการใช้งาน")}
              description={t("บันทึกค่า อ่านสีในตาราง และเวลาตรวจ")}
            />
            <MenuRow
              href="/settings/faq"
              icon={
                <RowIcon>
                  <HelpIcon size={22} />
                </RowIcon>
              }
              label={t("คำถามที่พบบ่อย")}
            />
            <MenuRow
              href="/settings/report"
              icon={
                <RowIcon>
                  <FlagIcon size={21} />
                </RowIcon>
              }
              label={t("รายงานปัญหา")}
              description={t("แอปทำงานผิดปกติ หรืออยากเสนอแนะ")}
            />
          </Category>

          <Category title={t("ความเป็นส่วนตัวและข้อตกลง")}>
            <MenuRow
              href="/settings/privacy"
              icon={
                <RowIcon>
                  <ShieldIcon size={21} />
                </RowIcon>
              }
              label={t("นโยบายความเป็นส่วนตัว")}
              description={
                patient.consentAt
                  ? t("ให้ความยินยอมเมื่อ {date}", {
                      date: formatDateYear(new Date(patient.consentAt)),
                    })
                  : undefined
              }
            />
            <MenuRow
              href="/settings/terms"
              icon={
                <RowIcon>
                  <FileTextIcon size={21} />
                </RowIcon>
              }
              label={t("ข้อกำหนดการใช้งาน")}
            />
            <MenuRow
              href="/settings/delete-account"
              icon={
                <RowIcon tone="danger">
                  <TrashIcon size={21} />
                </RowIcon>
              }
              label={t("ขอลบบัญชีและข้อมูล")}
              description={t("ส่งคำขอให้คลินิกดำเนินการ")}
            />
          </Category>
        </div>

        <SignOutButton className="lg:mx-auto lg:max-w-[420px]" />

        <footer className="pt-2 pb-4 text-center text-[13px] leading-relaxed text-muted">
          <p className="font-semibold">
            Glumate {t("เวอร์ชัน")} {process.env.NEXT_PUBLIC_APP_VERSION}
          </p>
          <p>{t("แอปนี้ใช้บันทึกค่าน้ำตาล ไม่ใช่เครื่องมือวินิจฉัยหรือรักษาโรค")}</p>
        </footer>
      </div>
    </>
  );
}
