// Fails when the ChillRoundGothic subsets in public/fonts/ lack a character the
// site uses, so new UI text or words can't silently fall back to a system font.
// Runs before `pnpm build`. Collects text exactly like scripts/font-subset.py:
// keep the two in step.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { brotliDecompressSync } from "node:zlib";

const root = new URL("../", import.meta.url).pathname;
const fonts = ["ChillRoundGothic-Medium.woff2", "ChillRoundGothic-Bold.woff2"];

// Character -> files it appears in.
const uses = new Map();
const use = (text, where) => {
  for (const ch of text) {
    if (/\s/.test(ch)) continue;
    if (!uses.has(ch)) uses.set(ch, new Set());
    uses.get(ch).add(where);
  }
};
const { words } = JSON.parse(readFileSync(join(root, "lib/words.json"), "utf8"));
for (const w of words) use(w.zh + w.topicZh + w.partOfSpeechZh, "lib/words.json");
const chinese = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/g;
function scan(dir) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) scan(path);
    else if (/\.tsx?$/.test(name))
      use((readFileSync(path, "utf8").match(chinese) ?? []).join(""), relative(root, path));
  }
}
scan(join(root, "app"));
scan(join(root, "components"));

/** Code points in a WOFF2 font's cmap (formats 4 and 12). */
function characters(file) {
  const buf = readFileSync(file);
  if (buf.toString("latin1", 0, 4) !== "wOF2") throw new Error(`${file} is not WOFF2`);
  let p = 48;
  const base128 = () => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = buf[p++];
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error("bad UIntBase128");
  };
  const tables = [];
  for (let i = buf.readUInt16BE(12); i > 0; i--) {
    const flags = buf[p++];
    const tag = flags & 0x3f;
    if (tag === 63) p += 4;
    const length = base128();
    const version = flags >> 6;
    // glyf and loca are transformed unless version 3; other tables only when not 0.
    const transformed = tag === 10 || tag === 11 ? version !== 3 : version !== 0;
    tables.push({ tag, size: transformed ? base128() : length });
  }
  const data = brotliDecompressSync(buf.subarray(p, p + buf.readUInt32BE(20)));
  let offset = 0;
  let cmap;
  for (const { tag, size } of tables) {
    if (tag === 0) cmap = data.subarray(offset, offset + size);
    offset += size;
  }
  const records = [];
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const at = cmap.readUInt32BE(8 + i * 8);
    records.push({ platform: cmap.readUInt16BE(4 + i * 8), table: cmap.subarray(at) });
  }
  const has = new Set();
  for (const { table: t } of records) {
    const format = t.readUInt16BE(0);
    if (format === 12) {
      for (let g = 0; g < t.readUInt32BE(12); g++)
        for (let c = t.readUInt32BE(16 + g * 12); c <= t.readUInt32BE(20 + g * 12); c++) has.add(c);
    } else if (format === 4) {
      const segments = t.readUInt16BE(6) / 2;
      const ends = 14, starts = ends + segments * 2 + 2;
      const deltas = starts + segments * 2, ranges = deltas + segments * 2;
      for (let s = 0; s < segments; s++) {
        const end = t.readUInt16BE(ends + s * 2), start = t.readUInt16BE(starts + s * 2);
        const delta = t.readInt16BE(deltas + s * 2), range = t.readUInt16BE(ranges + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let glyph = range === 0 ? c : t.readUInt16BE(ranges + s * 2 + range + (c - start) * 2);
          if (range !== 0 && glyph === 0) continue;
          glyph = (glyph + delta) & 0xffff;
          if (glyph) has.add(c);
        }
      }
    }
  }
  return has;
}

let failed = false;
for (const font of fonts) {
  const has = characters(join(root, "public/fonts", font));
  const missing = [...uses.keys()].filter((ch) => !has.has(ch.codePointAt(0)));
  if (!missing.length) continue;
  failed = true;
  console.error(`\n字体子集 public/fonts/${font} 缺少 ${missing.length} 个字：`);
  const byFile = new Map();
  for (const ch of missing)
    for (const file of uses.get(ch)) byFile.set(file, (byFile.get(file) ?? "") + ch);
  for (const [file, chars] of byFile) console.error(`  ${chars}  （${file}）`);
}
if (failed) {
  console.error(
    "\n这些字会显示成系统字体。运行 `uv run scripts/font-subset.py <原字体目录>` 重新生成子集，" +
      "再把 app/style.css 里字体网址的 ?v= 加一。详见 AGENTS.md 的「脚本」一节。\n",
  );
  process.exit(1);
}
console.log(`字体子集检查通过：${uses.size} 个字都在 ${fonts.join("、")} 里。`);
