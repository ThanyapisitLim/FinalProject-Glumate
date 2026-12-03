"use client";

import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { use, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { ChevronLeftIcon } from "@/components/icons";
import {
  Checkbox,
  ChoiceButton,
  ComputedField,
  FormError,
  Label,
  TextInput,
  primaryButtonClass,
} from "@/components/ui";
import {
  ApiError,
  eddFromGa,
  errorMessage,
  saveMe,
  toPatient,
  type ProfileInput,
} from "@/lib/api";
import {
  ageInYears,
  bmiLabel,
  calcBmi,
  formatDateInput,
  onlyDigits,
  parseThaiDate,
  toIsoDate,
} from "@/lib/format";
import { refreshLogbook } from "@/lib/logbook";
import {
  COMORBIDITIES,
  DIABETES_TYPES,
  TREATMENT_PLANS,
  currentGestationalAge,
  type Patient,
} from "@/lib/patient";
import { forgetAccount, setProfile, signOut, startDemo, useAccount } from "@/lib/auth";
import { useNow } from "@/lib/use-now";

type FormState = Omit<Patient, "hn" | "gaRecordedAt" | "consentAt"> & {
  consent: boolean;
};

function initialState(existing: Patient | null, now: Date): FormState {
  const ga = existing ? currentGestationalAge(existing, now) : null;
  return {
    firstName: existing?.firstName ?? "",
    lastName: existing?.lastName ?? "",
    dob: existing?.dob ?? "",
    prepregWeightKg: existing?.prepregWeightKg ?? "",
    heightCm: existing?.heightCm ?? "",
    gaWeeks: ga ? String(ga.weeks) : "",
    gaDays: ga ? String(ga.days) : "",
    edd: existing?.edd ?? "",
    diabetesType: existing?.diabetesType ?? null,
    diagnosedAt: existing?.diagnosedAt ?? "",
    comorbidities: existing?.comorbidities ?? [],
    drugAllergies: existing?.drugAllergies ?? "",
    treatmentPlans: existing?.treatmentPlans ?? [],
    consent: Boolean(existing?.consentAt),
  };
}

function toggle<T>(list: T[], value: T) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

/** Form → API shape. Throws a message for the patient when a date is incomplete or impossible. */
function toProfileInput(form: FormState, initial: FormState, now: Date): ProfileInput {
  const isoDate = (value: string, label: string) => {
    if (!value) return null;
    const d = parseThaiDate(value);
    if (!d) throw new ApiError(0, `${label}ไม่ถูกต้อง ใช้รูปแบบ วว/ดด/ปปปป (พ.ศ.)`);
    return toIsoDate(d);
  };
  // Only EDD is stored. It wins unless the patient changed just the gestational age.
  const eddEdited = form.edd !== initial.edd;
  const gaEdited = form.gaWeeks !== initial.gaWeeks || form.gaDays !== initial.gaDays;
  let edd = isoDate(form.edd, "กำหนดคลอด");
  if (form.gaWeeks !== "" && (!form.edd || (gaEdited && !eddEdited))) {
    edd = eddFromGa(Number(form.gaWeeks), Number(form.gaDays || 0), now);
  }
  return {
    firstName: form.firstName.trim() || null,
    lastName: form.lastName.trim() || null,
    birthDate: isoDate(form.dob, "วันเดือนปีเกิด"),
    prepregWeightKg: Number(form.prepregWeightKg) || null,
    heightCm: Number(form.heightCm) || null,
    edd,
    diabetesType: form.diabetesType,
    diagnosedAt: isoDate(form.diagnosedAt, "วันที่ได้รับการวินิจฉัย"),
    comorbidities: form.comorbidities,
    drugAllergies: form.drugAllergies.trim() || null,
    treatmentPlans: form.treatmentPlans,
  };
}

/** Keeps a decimal number like "62.5" while typing. */
const decimal = (raw: string) =>
  raw
    .replace(/[^\d.]/g, "")
    .replace(/(\..*)\./g, "$1")
    .slice(0, 5);

export function RegisterForm() {
  use(browser("The session is loaded in the browser and kept in memory."));

  const router = useRouter();
  const now = new Date(useNow());
  const account = useAccount();
  const [initial, setInitial] = useState(() => initialState(account?.patient ?? null, new Date()));
  const [form, setForm] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!account) redirect("/login");

  const isEdit = account.patient !== null;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const dob = parseThaiDate(form.dob);
  const age = dob ? ageInYears(dob, now) : null;
  const bmi = calcBmi(Number(form.prepregWeightKg), Number(form.heightCm));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.consent || !account || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const at = new Date();
      const input = toProfileInput(form, initial, at);
      let saved: Patient;
      if (account.demo) {
        saved = toPatient({ ...input, hn: account.hn, consentAt: at.toISOString() });
        startDemo(account.hn, saved);
      } else {
        const me = await saveMe(input);
        saved = toPatient(me);
        setProfile(me);
        refreshLogbook(); // the test plan may follow the diagnosis date
      }
      // This screen stays mounted between visits: show what was actually stored next time.
      const next = initialState(saved, at);
      setInitial(next);
      setForm(next);
      router.replace("/home");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        forgetAccount();
        return;
      }
      setError(errorMessage(err));
    }
    setSubmitting(false);
  }

  async function handleSignOut() {
    if (submitting) return;
    if (!window.confirm("ออกจากระบบ? ข้อความแชทที่บันทึกในเครื่องนี้จะถูกลบ")) return;
    setSubmitting(true);
    setError("");
    try {
      await signOut();
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b land:static border-divider bg-surface px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-3 md:px-8 md:pb-4">
        <div className="mx-auto flex max-w-[800px] items-center gap-1">
          <Link
            href={isEdit ? "/home" : "/login"}
            aria-label="ย้อนกลับ"
            className="-ml-1 grid size-11 place-items-center rounded-full text-ink hover:bg-tint-1"
          >
            <ChevronLeftIcon size={24} strokeWidth={2.2} />
          </Link>
          <h1 className="text-[22px] font-bold text-ink md:text-[26px]">
            ข้อมูลผู้ป่วย
          </h1>
        </div>
        <p className="mx-auto mt-0.5 max-w-[800px] pl-1 text-[14px] text-muted md:pl-12">
          ไม่แน่ใจช่องไหน เว้นว่างได้
        </p>
      </header>

      <div className="mx-auto w-full max-w-[800px] space-y-3.5 px-4 pt-4 md:space-y-5 md:px-8 md:pt-6">
        <Section n={1} title="ข้อมูลส่วนตัว">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_1fr_1fr_120px] md:gap-4">
            <div>
              <Label htmlFor="firstName">ชื่อ</Label>
              <TextInput
                id="firstName"
                autoComplete="given-name"
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="lastName">นามสกุล</Label>
              <TextInput
                id="lastName"
                autoComplete="family-name"
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="dob">วันเดือนปีเกิด</Label>
              <TextInput
                id="dob"
                inputMode="numeric"
                placeholder="วว/ดด/ปปปป"
                value={form.dob}
                onChange={(e) => set("dob", formatDateInput(e.target.value))}
                aria-describedby="age"
              />
            </div>
            <div>
              <Label htmlFor="age">อายุ</Label>
              <ComputedField id="age" value={age} suffix="ปี" />
            </div>
          </div>
        </Section>

        <Section n={2} title="ข้อมูลการตั้งครรภ์">
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 md:gap-4">
            <div>
              <Label htmlFor="weight">น้ำหนักก่อนตั้งครรภ์ (กก.)</Label>
              <TextInput
                id="weight"
                inputMode="decimal"
                value={form.prepregWeightKg}
                onChange={(e) =>
                  set("prepregWeightKg", decimal(e.target.value))
                }
              />
            </div>
            <div>
              <Label htmlFor="height">ส่วนสูง (ซม.)</Label>
              <TextInput
                id="height"
                inputMode="decimal"
                value={form.heightCm}
                onChange={(e) => set("heightCm", decimal(e.target.value))}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <Label htmlFor="bmi">BMI ก่อนตั้งครรภ์</Label>
              <ComputedField
                id="bmi"
                value={bmi}
                suffix={bmi !== null ? bmiLabel(bmi) : undefined}
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <Label htmlFor="gaWeeks">อายุครรภ์ปัจจุบัน</Label>
              <div className="grid grid-cols-2 gap-3 md:gap-4">
                <TextInput
                  id="gaWeeks"
                  inputMode="numeric"
                  suffix="สัปดาห์"
                  aria-label="อายุครรภ์ (สัปดาห์)"
                  value={form.gaWeeks}
                  onChange={(e) => {
                    const v = onlyDigits(e.target.value).slice(0, 2);
                    set(
                      "gaWeeks",
                      v === "" ? "" : String(Math.min(Number(v), 42)),
                    );
                  }}
                />
                <TextInput
                  inputMode="numeric"
                  suffix="วัน"
                  aria-label="อายุครรภ์ (วัน)"
                  value={form.gaDays}
                  onChange={(e) => {
                    const v = onlyDigits(e.target.value).slice(-1);
                    set(
                      "gaDays",
                      v === "" ? "" : String(Math.min(Number(v), 6)),
                    );
                  }}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edd">กำหนดคลอด (EDD)</Label>
              <TextInput
                id="edd"
                inputMode="numeric"
                placeholder="วว/ดด/ปปปป"
                value={form.edd}
                onChange={(e) => set("edd", formatDateInput(e.target.value))}
              />
            </div>
          </div>
        </Section>

        <Section n={3} title="ข้อมูลเบาหวานและการรักษา">
          <fieldset>
            <legend className="mb-2 text-[14px] font-semibold text-ink">
              ประเภทของเบาหวาน
            </legend>
            <div role="radiogroup" className="grid gap-2.5 md:grid-cols-2">
              {DIABETES_TYPES.map((t) => (
                <ChoiceButton
                  key={t.value}
                  selected={form.diabetesType === t.value}
                  onClick={() =>
                    set(
                      "diabetesType",
                      form.diabetesType === t.value ? null : t.value,
                    )
                  }
                  className="w-full text-left"
                >
                  {t.label}
                </ChoiceButton>
              ))}
            </div>
          </fieldset>
          <div className="md:max-w-[calc(50%-5px)]">
            <Label htmlFor="diagnosedAt">วันที่ได้รับการวินิจฉัย</Label>
            <TextInput
              id="diagnosedAt"
              inputMode="numeric"
              placeholder="วว/ดด/ปปปป"
              value={form.diagnosedAt}
              onChange={(e) =>
                set("diagnosedAt", formatDateInput(e.target.value))
              }
            />
          </div>
          <fieldset>
            <legend className="mb-2 text-[14px] font-semibold text-ink">
              โรคร่วม
            </legend>
            <div className="flex flex-wrap gap-2">
              {COMORBIDITIES.map((c) => (
                <ChoiceButton
                  key={c.value}
                  multi
                  selected={form.comorbidities.includes(c.value)}
                  onClick={() =>
                    set("comorbidities", toggle(form.comorbidities, c.value))
                  }
                >
                  {c.label}
                </ChoiceButton>
              ))}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="allergies">ประวัติการแพ้ยา</Label>
            <textarea
              id="allergies"
              rows={3}
              placeholder="เช่น แพ้ Penicillin (ผื่นขึ้น)"
              value={form.drugAllergies}
              onChange={(e) => set("drugAllergies", e.target.value)}
              className="w-full resize-none rounded-xl border-[1.5px] border-line bg-surface px-4 py-3 text-base text-ink outline-none transition placeholder:text-muted/55 focus:border-accent focus:ring-[3px] focus:ring-accent/15"
            />
          </div>
          <fieldset>
            <legend className="mb-2 text-[14px] font-semibold text-ink">
              แผนการรักษาปัจจุบัน
            </legend>
            <div className="flex flex-wrap gap-2">
              {TREATMENT_PLANS.map((t) => (
                <ChoiceButton
                  key={t.value}
                  multi
                  selected={form.treatmentPlans.includes(t.value)}
                  onClick={() =>
                    set("treatmentPlans", toggle(form.treatmentPlans, t.value))
                  }
                >
                  {t.label}
                </ChoiceButton>
              ))}
            </div>
          </fieldset>
        </Section>
      </div>

      <div className="mx-auto w-full max-w-[800px] px-4 pt-5 pb-[calc(24px+env(safe-area-inset-bottom))] md:flex md:items-center md:justify-between md:gap-6 md:px-8 md:pt-7 md:pb-12">
        <Checkbox
          checked={form.consent}
          onChange={(e) => set("consent", e.target.checked)}
          className="px-2"
        >
          ยินยอมให้ทีมแพทย์ดูข้อมูลที่บันทึก
        </Checkbox>
        <FormError message={error} />
        <button
          type="submit"
          disabled={!form.consent || submitting}
          className={`${primaryButtonClass} mt-4 md:mt-0 md:w-[320px] md:shrink-0`}
        >
          {isEdit ? "บันทึกการแก้ไข" : "บันทึกและเริ่มใช้งาน"}
        </button>
      </div>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={submitting}
        className="mx-auto mb-[calc(24px+env(safe-area-inset-bottom))] h-11 rounded-[14px] px-6 text-[15px] font-semibold text-accent transition hover:text-accent-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/40"
      >
        ออกจากระบบ
      </button>
    </form>
  );
}

function Section({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-[22px] bg-surface p-4 shadow-card md:space-y-5 md:rounded-[24px] md:p-6">
      <h2 className="flex items-center gap-3 text-[17px] font-bold text-ink">
        <span className="grid size-[26px] place-items-center rounded-full bg-primary text-[14px] text-on-primary">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
