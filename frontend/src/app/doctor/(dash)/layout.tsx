import type { Metadata } from "next";
import { TopBar } from "@/components/doctor/top-bar";

export const metadata: Metadata = { robots: { index: false } };

/** Signed-in only: proxy.ts checks for the session cookie, and the top bar confirms it with the backend. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar />
      <div className="flex flex-1 flex-col bg-[#FBF6F8]">{children}</div>
    </>
  );
}
