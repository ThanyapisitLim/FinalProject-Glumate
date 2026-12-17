"use client";

import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import { lang, t } from "@/lib/i18n";
import type { Doc } from "./content";
import { DraftNotice, Prose, SettingsPage } from "./settings-ui";

/** Guide / policy pages. Client-only: the language is chosen in the browser (lib/prefs.ts). */
export function DocView({ title, doc, draft, children }: { title: string; doc: Doc; draft?: boolean; children?: ReactNode }) {
  use(browser("The language is chosen in the browser."));
  return (
    <SettingsPage title={t(title)}>
      {draft ? <DraftNotice>{t("ร่าง: โรงพยาบาลต้องตรวจและแก้ข้อความนี้ก่อนใช้งานจริง")}</DraftNotice> : null}
      <Prose>
        {doc[lang].map((s, i) => (
          <div key={i} className="space-y-2">
            {s.title ? s.sub ? <h3>{s.title}</h3> : <h2>{s.title}</h2> : null}
            {s.body?.map((p) => <p key={p}>{p}</p>)}
            {s.list ? (
              <ul>
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </Prose>
      {children}
    </SettingsPage>
  );
}
