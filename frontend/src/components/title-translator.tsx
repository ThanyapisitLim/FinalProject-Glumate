"use client";

import { useEffect } from "react";
import { lang, t } from "@/lib/i18n";

/** Page titles are rendered on the server in Thai; keep the browser tab in the chosen language. */
export function TitleTranslator() {
  useEffect(() => {
    if (lang === "th") return;
    const translate = () => {
      const [page, ...rest] = document.title.split(" · ");
      const next = [t(page), ...rest].join(" · ");
      if (next !== document.title) document.title = next;
    };
    translate();
    const observer = new MutationObserver(translate);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
