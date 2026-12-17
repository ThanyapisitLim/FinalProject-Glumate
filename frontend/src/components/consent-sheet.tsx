import { CONSENT, CONSENT_CONTACT_PHONE } from "@/lib/consent";
import { lang, t } from "@/lib/i18n";

/** The research information sheet (lib/consent.ts) on a card: read before consenting, and again in settings. */
export function ConsentSheet() {
  const text = CONSENT[lang];
  return (
    <section className="space-y-3 rounded-[22px] bg-surface p-5 text-[16px] leading-relaxed text-body shadow-card md:rounded-[24px] md:p-6">
      <h2 className="text-[19px] font-bold leading-snug text-ink">{text.title}</h2>
      <p className="font-semibold text-ink">{text.project}</p>
      <p className="text-[14px] text-muted">{text.site}</p>
      <p>{text.intro}</p>
      {text.sections.map((s) => (
        <div key={s.title} className="space-y-2 pt-2">
          <h3 className="text-[17px] font-bold text-ink">{s.title}</h3>
          {s.body?.map((p) => <p key={p}>{p}</p>)}
          {s.list ? (
            <ul className="list-disc space-y-1 pl-5">
              {s.list.map((li) => (
                <li key={li}>{li}</li>
              ))}
            </ul>
          ) : null}
          {s.after?.map((p) => <p key={p}>{p}</p>)}
        </div>
      ))}
      {CONSENT_CONTACT_PHONE ? (
        <p>
          {t("โทรศัพท์")}:{" "}
          <a href={`tel:${CONSENT_CONTACT_PHONE}`} className="font-semibold text-accent">
            {CONSENT_CONTACT_PHONE}
          </a>
        </p>
      ) : null}
    </section>
  );
}
