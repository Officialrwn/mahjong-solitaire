#!/usr/bin/env python3
"""Inline the fonts into the mockup template: python3 build.py game-v1 -> ../game-v1.html"""
import base64, pathlib, sys

here = pathlib.Path(__file__).parent
name = sys.argv[1] if len(sys.argv) > 1 else "game-v1"
VI = "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"
LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"


def face(family, file, weight, rng=None):
    data = base64.b64encode((here / file).read_bytes()).decode()
    r = f";unicode-range:{rng}" if rng else ""
    return f'@font-face{{font-family:"{family}";font-weight:{weight};font-display:block;src:url(data:font/woff2;base64,{data}) format("woff2"){r}}}'


css = "\n".join(
    [face("Be Vietnam Pro", f"be-vietnam-pro-{s}-{w}-normal.woff2", w, LATIN if s == "latin" else VI)
     for w in (500, 700) for s in ("latin", "vietnamese")]
    + [face("TileCJK", "tiles-cjk.woff2", 700)]
)
src = (here / f"{name}.template.html").read_text()
(here.parent / f"{name}.html").write_text(src.replace("/*FONTS*/", css))
print("wrote", here.parent / f"{name}.html")
