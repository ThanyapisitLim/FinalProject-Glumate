"use client";

import { LineMark } from "@/components/line-mark";
import { useDoctorData, type LinkRequest } from "@/lib/doctor/data";
import { cx } from "@/lib/format";
import { useNow } from "@/lib/use-now";

/**
 * First-time sign-in codes. A patient at the clinic signs in with LINE, enters HN + phone and taps
 * "ขอรหัสจากคุณหมอ"; the code shows only here, and the doctor reads it out after checking the LINE
 * name and picture against the person in the room. Hidden when nobody is waiting.
 * TODO: poll GET /api/doctor/link-requests every few seconds once the dashboard uses the API.
 */
export function LinkRequests() {
  const { linkRequests } = useDoctorData();
  const now = useNow(1000);
  const live = linkRequests.filter((r) => new Date(r.expiresAt).getTime() > now);
  if (!live.length) return null;

  return (
    <section aria-labelledby="link-requests-title" className="mt-6">
      <h2 id="link-requests-title" className="mb-3 flex items-center gap-2.5 text-[18px] font-bold text-ink">
        <span className="relative flex size-2.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary-hover opacity-75" />
          <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
        </span>
        ผู้ป่วยรอรหัสเข้าใช้ครั้งแรก
      </h2>
      <ul className="space-y-3">
        {live.map((r) => (
          <Request key={`${r.patientId}-${r.ref}`} request={r} now={now} />
        ))}
      </ul>
    </section>
  );
}

function Request({ request: r, now }: { request: LinkRequest; now: number }) {
  const left = Math.max(0, Math.round((new Date(r.expiresAt).getTime() - now) / 1000));
  return (
    <li className="grid overflow-hidden rounded-[22px] bg-surface shadow-card md:grid-cols-2">
      <div className="flex items-center gap-4 p-5 md:p-6">
        <span className="relative shrink-0">
          {r.linePicture ? (
            // eslint-disable-next-line @next/next/no-img-element -- LINE profile picture
            <img src={r.linePicture} alt="" className="size-14 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="grid size-14 place-items-center rounded-full bg-tint-3 text-[22px] font-bold text-accent"
            >
              {r.lineName.slice(0, 1)}
            </span>
          )}
          <LineMark className="absolute -right-1 -bottom-1 size-6 rounded-md border-2 border-surface text-[7px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[20px] font-bold text-ink">{r.lineName || "—"}</p>
          <p className="text-[15px] text-muted">
            ชื่อ LINE · HN <span className="font-semibold text-body tabular-nums">{r.hn}</span>
            {r.patientName ? ` · ${r.patientName}` : ""}
          </p>
        </div>
      </div>

      <div className="border-t border-divider p-5 md:border-t-0 md:border-l md:p-6">
        <p
          className="text-[44px] leading-none font-bold tracking-[0.08em] text-accent tabular-nums"
          aria-label={`รหัส ${r.code.split("").join(" ")}`}
        >
          {r.code.slice(0, 3)} {r.code.slice(3)}
        </p>
        <p className={cx("mt-2 text-[14px] tabular-nums", left < 60 ? "font-bold text-missed" : "text-muted")}>
          หมดอายุใน {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} · Ref {r.ref}
        </p>
      </div>
    </li>
  );
}
