export const SITE_URL = "https://wordyou.hmlab.app";
/** The site's name in metadata and the installed app: 单词悠 only, never "WordYou". */
export const SITE_NAME = "单词悠";
export const SITE_TITLE = `${SITE_NAME} · 看图学英语单词`;
export const SITE_DESCRIPTION =
  "给零基础孩子的英语单词卡片：按主题、词性、难度浏览，每个单词配绘本风插画和发音。";
export const SITE_KEYWORDS = [
  "儿童英语单词",
  "看图学英语",
  "英语启蒙",
  "单词卡片",
  "英语单词发音",
  "幼儿英语",
];
/** Open Graph tags for a page. Pages must pass all of them: a page's
 * `openGraph` replaces the layout's instead of merging with it. */
export function openGraph(title: string, description: string, url?: string) {
  return {
    type: "website" as const,
    siteName: SITE_NAME,
    locale: "zh_CN",
    title,
    description,
    url,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: SITE_NAME }],
  };
}
/** Top of the `.book` background; used for the manifest, theme color and splash. */
export const PAPER = "#fffdf4";
