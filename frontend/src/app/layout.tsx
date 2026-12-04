import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { TitleTranslator } from "@/components/title-translator";
import { PREFS_SCRIPT } from "@/lib/prefs";
import "./globals.css";

const plexThai = IBM_Plex_Sans_Thai({
  weight: ["400", "500", "600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-plex-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Glumate", template: "%s · Glumate" },
  description: "บันทึกค่าน้ำตาลระหว่างตั้งครรภ์ ส่งถึงทีมแพทย์",
  applicationName: "Glumate",
};

export const viewport: Viewport = {
  themeColor: "#FAD4E1",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/*
 * Breakpoints (Tailwind defaults):
 *   base  phones (designed at 390px)
 *   md    ≥744px  iPad portrait (incl. iPad mini) — wider, roomier layouts, still a bottom tab bar
 *   lg    ≥1024px iPad landscape / iPad Pro / desktop — left sidebar, multi-column layouts
 *   land  phone held sideways (≥640 wide, ≤500 tall) — compact side rail, nothing sticky
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // PREFS_SCRIPT sets lang before React hydrates.
    <html lang="th" className={`${plexThai.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg font-sans">
        <TitleTranslator />
        {children}
      </body>
    </html>
  );
}
