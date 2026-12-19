// Renders the PNG icons and the share image (public/og.jpg) from app/icon.svg.
// Run `pnpm icons` after changing the icon or scripts/og-title.svg, then commit the output.
import { readFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const icon = await readFile(new URL("app/icon.svg", root));
const paper = "#fffdf4";

/** The icon at `size` px, on a transparent background. */
const art = (size) =>
  sharp(icon, { density: (72 * size) / 100 })
    .resize(size, size)
    .png()
    .toBuffer();

/** The icon centered on a paper square, filling `scale` of it. */
async function tile(size, scale) {
  const inner = Math.round(size * scale);
  return sharp({
    create: { width: size, height: size, channels: 4, background: paper },
  })
    .composite([{ input: await art(inner), gravity: "center" }])
    .png();
}

await mkdir(new URL("public/icons/", root), { recursive: true });
const out = (path) => new URL(path, root).pathname;

for (const size of [192, 512])
  await sharp(await art(size)).toFile(out(`public/icons/icon-${size}.png`));
// Maskable icons are cropped to a circle of 80% diameter, so keep the girl inside it.
await (await tile(512, 0.66)).toFile(out("public/icons/maskable-512.png"));
// iOS fills transparency with black and rounds the corners itself.
await (await tile(180, 0.8)).toFile(out("app/apple-icon.png"));

// Share image: the girl, and 「单词悠」 below her. The letters are outlines from
// the site's own font, made by scripts/og-title.py (sharp can't use a font file).
const [width, height] = [1200, 630];
const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs><radialGradient id="g" cx="50%" cy="0%" r="110%">
    <stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#ffefcf"/>
  </radialGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
</svg>`);
const { data: title, info } = await sharp(
  await readFile(new URL("scripts/og-title.svg", root)),
)
  .png()
  .toBuffer({ resolveWithObject: true });
const girl = 300;
const gap = 34;
const top = Math.round((height - girl - gap - info.height) / 2);
await sharp(background)
  .composite([
    { input: await art(girl), left: (width - girl) / 2, top },
    {
      input: title,
      left: Math.round((width - info.width) / 2),
      top: top + girl + gap,
    },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(out("public/og.jpg"));

console.log("Wrote public/icons/*.png, app/apple-icon.png, public/og.jpg");
