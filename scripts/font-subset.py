# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools>=4.50", "brotli>=1.1"]
# ///
"""Rebuilds public/fonts/ChillRoundGothic-{Medium,Bold}.woff2 with every character
the site needs: all text in lib/words.json's Chinese fields, plus every Chinese
character and full-width punctuation mark in app/ and components/.

Usage (needs uv, https://docs.astral.sh/uv/):

    uv run scripts/font-subset.py <folder with ChillRoundGothic_Medium.ttf and _Bold.ttf>

The full fonts come from https://github.com/Warren2060/ChillRoundGothic (ttf/
folder, OFL 1.1). Latin text is set in Fredoka, so it is left out.
scripts/check-fonts.mjs checks the result before every build and collects text
the same way: keep the two in step.
"""

import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
source = Path(sys.argv[1])

words = json.loads((root / "lib/words.json").read_text())["words"]
text = "".join(w["zh"] + w["topicZh"] + w["partOfSpeechZh"] for w in words)
chinese = re.compile(r"[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]")
for folder in ("app", "components"):
    for file in sorted((root / folder).rglob("*.ts*")):
        text += "".join(chinese.findall(file.read_text()))
chars = "".join(sorted(set(text) - set(" \n")))

for weight in ("Medium", "Bold"):
    target = root / f"public/fonts/ChillRoundGothic-{weight}.woff2"
    before = set(TTFont(target).getBestCmap()) if target.exists() else set()
    options = subset.Options()
    options.flavor = "woff2"
    font = subset.load_font(source / f"ChillRoundGothic_{weight}.ttf", options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=chars)
    subsetter.subset(font)
    missing = [c for c in chars if ord(c) not in font.getBestCmap()]
    subset.save_font(font, target, options)
    after = set(TTFont(target).getBestCmap())
    added = "".join(chr(c) for c in sorted(after - before))
    removed = "".join(chr(c) for c in sorted(before - after))
    print(f"{target.name}: {len(after)} chars, {target.stat().st_size // 1024} KB")
    print(f"  added: {added or '-'}  removed: {removed or '-'}")
    if missing:
        print(f"  not in the full font either: {''.join(missing)}")
