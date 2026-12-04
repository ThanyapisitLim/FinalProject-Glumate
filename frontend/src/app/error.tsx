"use client";

import { primaryButtonClass } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { resetAccountLoad } from "@/lib/auth";
import { resetChatLoad } from "@/lib/chat";
import { resetLogbookLoad } from "@/lib/logbook";
import { resetPrescriptionsLoad } from "@/lib/prescriptions";
import { t } from "@/lib/i18n";

/** Mostly seen when the session can't be loaded because the backend is unreachable. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-6 px-6 py-12 text-center">
      <p role="alert" className="text-[17px] font-semibold text-ink">
        {errorMessage(error)}
      </p>
      <button
        type="button"
        onClick={() => {
          resetAccountLoad();
          resetChatLoad();
          resetLogbookLoad();
          resetPrescriptionsLoad();
          retry();
        }}
        className={primaryButtonClass}
      >
        {t("ลองใหม่")}
      </button>
    </main>
  );
}
