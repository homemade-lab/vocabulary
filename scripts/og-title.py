# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools>=4.50", "brotli>=1.1"]
# ///
"""Writes scripts/og-title.svg: 「单词悠」 as outlines from the site's ChillRoundGothic
Bold subset, which scripts/icons.mjs puts under the girl in public/og.jpg.

sharp can't set text in a font file on macOS (its Pango goes through the
system's font list), so the letters are drawn as paths instead.

Usage: uv run scripts/og-title.py   (then `pnpm icons`)
"""

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
SIZE = 112  # font size in px
SPACING = 6  # extra px between letters
# Same colors as the header logo: ink, with 悠 in the book theme's green.
LETTERS = [("单", "#50392c"), ("词", "#50392c"), ("悠", "#447955")]

font = TTFont(root / "public/fonts/ChillRoundGothic-Bold.woff2")
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
upm = font["head"].unitsPerEm
spacing = SPACING * upm / SIZE

x = 0
paths = []
box = [float("inf"), float("inf"), float("-inf"), float("-inf")]
for char, color in LETTERS:
    glyph = glyphs[cmap[ord(char)]]
    pen = SVGPathPen(glyphs)
    glyph.draw(pen)
    bounds = BoundsPen(glyphs)
    glyph.draw(bounds)
    x0, y0, x1, y1 = bounds.bounds
    box = [min(box[0], x + x0), min(box[1], y0), max(box[2], x + x1), max(box[3], y1)]
    paths.append(
        f'<path fill="{color}" transform="translate({x:g} 0) scale(1 -1)" d="{pen.getCommands()}"/>'
    )
    x += glyph.width + spacing

left, bottom, right, top = box
scale = SIZE / upm
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{(right - left) * scale:.0f}" '
    f'height="{(top - bottom) * scale:.0f}" viewBox="{left:g} {-top:g} {right - left:g} {top - bottom:g}">\n'
    + "\n".join(paths)
    + "\n</svg>\n"
)
out = root / "scripts/og-title.svg"
out.write_text(svg)
print(f"Wrote {out.relative_to(root)} ({len(svg) // 1024} KB)")
