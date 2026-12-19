"use client";
import { useEffect } from "react";
import { levelImages, paths, words } from "./words";

const idle = () =>
  new Promise((resolve) =>
    "requestIdleCallback" in window
      ? requestIdleCallback(resolve, { timeout: 3000 })
      : setTimeout(resolve, 1500),
  );

/** Registers public/sw.js and asks it to download everything for offline use. */
export default function Pwa() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator))
      return;
    let cancelled = false;
    (async () => {
      await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      // Installed apps may keep their storage; the browser decides.
      if (matchMedia("(display-mode: standalone)").matches)
        navigator.storage?.persist?.();
      const { active } = await navigator.serviceWorker.ready;
      if (document.readyState !== "complete")
        await new Promise((resolve) =>
          addEventListener("load", resolve, { once: true }),
        );
      await idle();
      if (cancelled || !active) return;
      // Files this page already loaded, including the /_next/static ones the
      // worker uses to notice a new deploy.
      const loaded = [
        ...performance.getEntriesByType("resource").map((entry) => entry.name),
        ...Array.from(document.querySelectorAll("script[src]"), (el) => (el as HTMLScriptElement).src),
        ...Array.from(document.querySelectorAll('link[rel="stylesheet"]'), (el) => (el as HTMLLinkElement).href),
      ].filter((url) => new URL(url).origin === location.origin);
      const saveData = (navigator as { connection?: { saveData?: boolean } })
        .connection?.saveData;
      const everything = saveData
        ? []
        : [
            ...paths,
            ...levelImages,
            ...words.flatMap((w) => [w.image, `/audio/${w.audioFile}`]),
          ];
      active.postMessage({ type: "precache", urls: [...loaded, ...everything] });
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
