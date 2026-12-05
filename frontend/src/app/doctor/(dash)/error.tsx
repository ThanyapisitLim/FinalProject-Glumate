"use client";

import { primaryBtn } from "@/components/doctor/ui";
import { errorMessage } from "@/lib/api";

/** Mostly seen when the backend can't be reached. The data stores retry on the next load. */
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <p role="alert" className="text-[18px] font-semibold text-ink">
        {errorMessage(error)}
      </p>
      <button type="button" onClick={retry} className={primaryBtn}>
        ลองใหม่
      </button>
    </main>
  );
}
