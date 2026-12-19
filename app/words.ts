import vocabulary from "@/lib/words.json";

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
