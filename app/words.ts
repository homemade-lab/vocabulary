import vocabulary from "@/lib/words.json";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "./site";

const topics = new Map(vocabulary.words.map((w) => [w.topic, w.topicZh]));
const parts = new Map(
  vocabulary.words.map((w) => [w.partOfSpeech, w.partOfSpeechZh]),
);
const levels = [
  ["Starter", "初识"],
  ["Mover", "探索"],
  ["Flyer", "进阶"],
];

export const groups = [
  Array.from(topics),
  Array.from(parts, ([en, zh]) => [en + "s", zh]),
  levels,
];

export const words = vocabulary.words.map((word) => {
  const topic = groups[0].findIndex(([en]) => en === word.topic);
  const part = groups[1].findIndex(([, zh]) => zh === word.partOfSpeechZh);
  return {
    ...word,
    image: `/illustrations/${word.imageFile}`,
    tone: topic % 6,
    groups: [topic, part, word.level - 1],
  };
});

/** Pictures for the Starter / Mover / Flyer tiles. */
export const levelImages = [
  "/illustrations/levels/starter.webp",
  "/illustrations/levels/mover.webp",
  words.find((word) => word.id === 26)!.image,
];

export function cardsFor(mode: number, group: number | null) {
  return group === null ? [] : words.filter((w) => w.groups[mode] === group);
}

// Routes: "/" "/parts" "/levels" show the home page with that tab selected;
// "/topics/<slug>" "/parts/<slug>" "/levels/<slug>" show one group's word list.
// Single cards have no URL of their own (see the history notes in home.tsx).
export type View = { mode: number; group: number | null };

export const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const sections = ["topics", "parts", "levels"];
const homes = ["/", "/parts", "/levels"];
const slugs = groups.map((items) => items.map(([en]) => slug(en)));

export function pathFor({ mode, group }: View) {
  return group === null ? homes[mode] : `/${sections[mode]}/${slugs[mode][group]}`;
}

/** The view for a pathname, or null when no page exists there. */
export function parsePath(pathname: string): View | null {
  const home = homes.indexOf(pathname);
  if (home >= 0) return { mode: home, group: null };
  const [section, name, ...rest] = pathname.split("/").filter(Boolean);
  const mode = sections.indexOf(section);
  const group = mode < 0 ? -1 : slugs[mode].indexOf(name);
  return group < 0 || rest.length ? null : { mode, group };
}

export const paths = [
  ...homes,
  ...groups.flatMap((items, mode) =>
    items.map((_, group) => pathFor({ mode, group })),
  ),
];

const modeNames = ["主题", "词性", "难度"];

/** Page title (without the site-name suffix), full title and description for a view. */
export function describe({ mode, group }: View) {
  if (group === null) {
    const names = groups[mode].map(([, zh]) => zh).join("、");
    const title = mode === 0 ? null : `按${modeNames[mode]}学英语单词`;
    const description =
      mode === 0
        ? SITE_DESCRIPTION
        : mode === 1
          ? `${names}……按词性浏览儿童英语单词卡片，每个单词配绘本风插画和发音。`
          : `从${names}由浅入深，按难度浏览儿童英语单词卡片，每个单词配绘本风插画和发音。`;
    return {
      title,
      fullTitle: title ? `${title} | ${SITE_NAME}` : SITE_TITLE,
      description,
      keywords: [] as string[],
    };
  }
  const [en, zh] = groups[mode][group];
  const cards = cardsFor(mode, group);
  // Example words in English only, without their Chinese meaning.
  const sample = [...new Set(cards.slice(0, 8).map((w) => w.en))].join("、");
  // No word counts in titles or descriptions: the list keeps growing.
  const more = cards.length > 8 ? " 等" : "";
  const subject = [`「${zh}」主题的英语单词`, `英语${zh}`, `「${zh}」难度的英语单词`][mode];
  const title = `${zh} ${en} · 英语单词`;
  return {
    title,
    fullTitle: `${title} | ${SITE_NAME}`,
    description: `看图学${subject}：${sample}${more}，点图片就能听发音，适合零基础孩子跟读。`,
    keywords: [`${zh}英语单词`, `${en.toLowerCase()} 英语单词`],
  };
}
