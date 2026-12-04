"use client";

/**
 * Minimal doctor dashboard: codes for linking a patient's LINE (shown only here, read out to the
 * patient in the room) and the doctor's patients. Thai only for now.
 */
import { use, useCallback, useEffect, useState } from "react";
import { browser } from "react-dom";
import { Logo } from "@/components/logo";
import { ApiError, errorMessage } from "@/lib/api";
import {
  doctorLogout,
  getDoctorMe,
  getDoctorPatients,
  getLinkRequests,
  unlinkPatientLine,
  type Doctor,
  type DoctorPatient,
  type LinkRequest,
} from "@/lib/doctor-api";
import { cx, formatPhone } from "@/lib/format";
import { useNow } from "@/lib/use-now";

/** A patient waits in front of the doctor for the code, so check often. */
const LINK_POLL_MS = 3_000;
const PATIENTS_POLL_MS = 30_000;

const toLogin = () => window.location.replace("/doctor/login");

export function DoctorDashboard() {
  use(browser("The doctor's session is checked from the browser."));
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [patients, setPatients] = useState<DoctorPatient[]>([]);
  const [requests, setRequests] = useState<LinkRequest[]>([]);
  const [error, setError] = useState("");

  const fail = useCallback((err: unknown) => {
    if (err instanceof ApiError && err.status === 401) toLogin();
    else setError(errorMessage(err));
  }, []);

  const loadPatients = useCallback(() => getDoctorPatients().then(setPatients, fail), [fail]);
  const loadRequests = useCallback(
    () =>
      getLinkRequests().then((r) => {
        setRequests(r);
        setError("");
      }, fail),
    [fail],
  );

  useEffect(() => {
    getDoctorMe().then(setDoctor, fail);
    loadPatients();
    loadRequests();
    const a = setInterval(loadRequests, LINK_POLL_MS);
    const b = setInterval(loadPatients, PATIENTS_POLL_MS);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [fail, loadPatients, loadRequests]);

  // A link that just succeeded shows up as "เชื่อมแล้ว" without waiting for the next poll.
  const pendingIds = requests.map((r) => r.patientId).join();
  useEffect(() => {
    loadPatients();
  }, [pendingIds, loadPatients]);

  async function signOut() {
    await doctorLogout().catch(() => {});
    toLogin();
  }

  async function unlink(p: DoctorPatient) {
    const who = p.name ? `${p.name} (HN ${p.hn})` : `HN ${p.hn}`;
    if (!window.confirm(`ยกเลิกการเชื่อม LINE ของ ${who}?\nผู้ป่วยต้องมาเชื่อม LINE ใหม่ที่คลินิกจึงจะเข้าสู่ระบบได้`)) return;
    try {
      await unlinkPatientLine(p.id);
      await loadPatients();
    } catch (err) {
      fail(err);
    }
  }

  if (!doctor) return error ? <p className="p-8 text-center text-muted">{error}</p> : null;

  return (
    <>
      <header className="border-b border-divider bg-surface px-4 py-3 md:px-8">
        <div className="mx-auto flex max-w-[1100px] items-center gap-3">
          <Logo size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-muted">Glumate · แพทย์</p>
            <p className="truncate text-[17px] font-bold text-ink">{doctor.name}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="h-10 rounded-xl border-[1.5px] border-line px-4 text-[15px] font-semibold text-accent hover:border-accent"
          >
            ออกจากระบบ
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1100px] space-y-8 px-4 py-6 md:px-8 md:py-8">
        {error ? (
          <p role="alert" className="rounded-xl bg-high-bg px-4 py-3 text-[15px] font-semibold text-high">
            {error}
          </p>
        ) : null}

        <section aria-labelledby="link-title">
          <h1 id="link-title" className="text-[22px] font-bold text-ink">รหัสเชื่อม LINE</h1>
          <p className="mt-1 text-[15px] text-muted">
            ตรวจว่าชื่อและรูป LINE เป็นของผู้ป่วยที่อยู่ตรงหน้า แล้วจึงบอกรหัส · ห้ามบอกรหัสทางโทรศัพท์หรือแชท
          </p>
          {requests.length === 0 ? (
            <p className="mt-4 rounded-[22px] bg-surface px-5 py-8 text-center text-[16px] text-muted shadow-card">
              ยังไม่มีคำขอ เมื่อผู้ป่วยกด &quot;ขอรหัสจากคุณหมอ&quot; รหัสจะขึ้นที่นี่
            </p>
          ) : (
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {requests.map((r) => (
                <LinkRequestCard key={`${r.patientId}-${r.ref}`} request={r} />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="patients-title">
          <h2 id="patients-title" className="text-[22px] font-bold text-ink">
            ผู้ป่วย <span className="text-[17px] font-semibold text-muted">({patients.length})</span>
          </h2>
          <div className="mt-4 overflow-x-auto rounded-[22px] bg-surface shadow-card">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="border-b border-divider text-[13px] text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">HN</th>
                  <th className="px-5 py-3 font-semibold">ชื่อ</th>
                  <th className="px-5 py-3 font-semibold">เบอร์โทร</th>
                  <th className="px-5 py-3 font-semibold">ลงทะเบียน</th>
                  <th className="px-5 py-3 font-semibold">LINE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-semibold text-ink tabular-nums">{p.hn}</td>
                    <td className="px-5 py-3 text-body">{p.name ?? <span className="text-muted">—</span>}</td>
                    <td className="px-5 py-3 text-body tabular-nums">{formatPhone(p.phone)}</td>
                    <td className="px-5 py-3">
                      {p.registeredAt ? (
                        <span className="text-ok">✓ {formatDate(p.registeredAt)}</span>
                      ) : (
                        <span className="text-muted">ยังไม่ลงทะเบียน</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {p.lineLinkedAt ? (
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="text-ok">✓ เชื่อมแล้ว</span>
                          <button
                            type="button"
                            onClick={() => unlink(p)}
                            className="text-[14px] font-semibold text-accent underline-offset-2 hover:underline"
                          >
                            ยกเลิก
                          </button>
                        </span>
                      ) : (
                        <span className="text-muted">ยังไม่เชื่อม</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

function LinkRequestCard({ request: r }: { request: LinkRequest }) {
  const now = useNow(1000);
  const left = Math.max(0, Math.round((new Date(r.expiresAt).getTime() - now) / 1000));
  return (
    <li className={cx("rounded-[22px] bg-surface p-5 shadow-card", left === 0 && "opacity-50")}>
      <div className="flex items-center gap-3">
        {r.linePicture ? (
          // eslint-disable-next-line @next/next/no-img-element -- LINE profile picture
          <img src={r.linePicture} alt="" className="size-14 rounded-full object-cover" />
        ) : (
          <span className="size-14 rounded-full bg-[#06C755]" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="text-[13px] text-muted">ชื่อ LINE</p>
          <p className="truncate text-[18px] font-bold text-ink">{r.lineName || "—"}</p>
        </div>
      </div>
      <p className="mt-4 text-[15px] text-body">
        HN <strong className="text-ink">{r.hn}</strong>
        {r.patientName ? ` · ${r.patientName}` : ""}
      </p>
      <p
        className="mt-3 text-[44px] leading-none font-bold tracking-[0.12em] text-accent tabular-nums"
        aria-label={`รหัส ${r.code.split("").join(" ")}`}
      >
        {r.code.slice(0, 3)} {r.code.slice(3)}
      </p>
      <p className="mt-2 text-[14px] text-muted tabular-nums">
        Ref {r.ref} · {left > 0 ? `หมดอายุใน ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "หมดอายุแล้ว"}
      </p>
    </li>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
}
