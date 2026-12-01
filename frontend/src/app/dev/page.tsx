import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevLauncher } from "./dev-launcher";

export const metadata: Metadata = { title: "Dev", robots: { index: false } };

/** Development-only shortcut into each screen with demo data. Returns 404 in production builds. */
export default function DevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevLauncher />;
}
