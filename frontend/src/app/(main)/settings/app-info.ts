import { lang } from "@/lib/i18n";

/** Device details for support requests. Nothing about the patient's health. */
export const appInfo = (): Record<string, string> => ({
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION ?? "",
  userAgent: navigator.userAgent,
  language: lang,
  screen: `${window.screen.width}x${window.screen.height}@${window.devicePixelRatio}`,
});
