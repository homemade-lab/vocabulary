// Build stamp in Beijing time, e.g. "2026.12.19 14:30". The menu shows it and
// /version.json serves it, so 检查更新 can tell whether a newer deploy is
// online. Kept in process.env so build workers that load this file again
// reuse it.
process.env.WORDYOU_VERSION ??= new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
  dateStyle: "short",
  timeStyle: "short",
})
  .format(new Date())
  .replaceAll("-", ".");

export default {
  devIndicators: false,
  env: { WORDYOU_VERSION: process.env.WORDYOU_VERSION },
  async headers() {
    return [
      {
        // Browsers must always see the latest service worker.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};
