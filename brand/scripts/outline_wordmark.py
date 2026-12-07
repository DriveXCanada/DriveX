#!/usr/bin/env python3
"""
Build OUTLINED DriveX wordmark + lockup SVGs (no font needed to display them).

The SVGs in logo/svg/ named *wordmark* and *lockup* use live text, so they only
look right where Fraunces is loaded (e.g. inline on the website). Run this once
to produce font-free versions for <img> tags, email signatures, print, Canva, etc.

Requires: Python 3.9+, `pip install fonttools`
Usage:
    python scripts/outline_wordmark.py                 # downloads Fraunces from google/fonts
    python scripts/outline_wordmark.py --font path.ttf # use a local Fraunces variable TTF
Output: logo/svg/outlined/*.svg
"""
import argparse, io, os, sys, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FRAUNCES_URL = ("https://raw.githubusercontent.com/google/fonts/main/ofl/fraunces/"
                "Fraunces%5BSOFT%2CWONK%2Copsz%2Cwght%5D.ttf")
NAVY, LOBSTER, CREAM, CORAL = "#1B2E45", "#C8452D", "#F6F1E7", "#D9533A"
SIZE = 112          # font size in SVG units (matches the brand board)
TRACKING = -2       # letter-spacing in SVG units


def load_font(path):
    if path:
        font = TTFont(path)
    else:
        print("Downloading Fraunces from google/fonts ...")
        data = urllib.request.urlopen(FRAUNCES_URL, timeout=60).read()
        font = TTFont(io.BytesIO(data))
    if "fvar" in font:
        axes = {a.axisTag: a for a in font["fvar"].axes}
        loc = {}
        for tag, val in (("wght", 600), ("opsz", 144), ("SOFT", 0), ("WONK", 0)):
            if tag in axes:
                a = axes[tag]
                loc[tag] = max(a.minValue, min(a.maxValue, val))
        font = instantiateVariableFont(font, loc)
    return font


def kern_value(font, left, right):
    """Pair kerning from a simple GPOS PairPos (format 1/2); 0 if not found."""
    if "GPOS" not in font:
        return 0
    gpos = font["GPOS"].table
    for lookup in gpos.LookupList.Lookup:
        for st in lookup.SubTable:
            if lookup.LookupType == 9:
                st = st.ExtSubTable
            if getattr(st, "LookupType", lookup.LookupType) != 2 or not hasattr(st, "Format"):
                continue
            cov = st.Coverage.glyphs
            if left not in cov:
                continue
            if st.Format == 1:
                ps = st.PairSet[cov.index(left)]
                for pvr in ps.PairValueRecord:
                    if pvr.SecondGlyph == right and pvr.Value1 is not None:
                        return getattr(pvr.Value1, "XAdvance", 0) or 0
            elif st.Format == 2:
                c1 = st.ClassDef1.classDefs.get(left, 0)
                c2 = st.ClassDef2.classDefs.get(right, 0)
                v = st.Class1Record[c1].Class2Record[c2].Value1
                if v is not None and getattr(v, "XAdvance", 0):
                    return v.XAdvance
    return 0


def word_paths(font, text, colors, x0, baseline):
    """Return (list of (path_d, color)), advance width in SVG units."""
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    scale = SIZE / upm
    x = x0
    out = []
    names = [cmap[ord(ch)] for ch in text]
    for i, name in enumerate(names):
        pen = SVGPathPen(gs)
        tpen = TransformPen(pen, (scale, 0, 0, -scale, x, baseline))
        gs[name].draw(tpen)
        out.append((pen.getCommands(), colors[i]))
        adv = font["hmtx"][name][0]
        if i + 1 < len(names):
            adv += kern_value(font, name, names[i + 1])
        x += adv * scale + TRACKING
    return out, x - x0


def glyph_mark(tile, bar, arrow, transform):
    return (f'<g transform="{transform}"><rect width="200" height="200" rx="40" fill="{tile}"/>'
            f'<line x1="50" y1="50" x2="150" y2="150" stroke="{bar}" stroke-width="26"/>'
            f'<line x1="50" y1="150" x2="132" y2="68" stroke="{arrow}" stroke-width="26"/>'
            f'<polygon points="164,36 114,54 146,86" fill="{arrow}"/></g>')


def write(path, width, height, body):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.1f} {height}" '
           f'role="img" aria-label="DriveX"><title>DriveX</title>{body}</svg>\n')
    open(path, "w").write(svg)
    print("wrote", path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", help="local Fraunces variable TTF")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "logo", "svg", "outlined"))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    font = load_font(args.font)

    for suffix, ink, xcol, tile, bar, arrow in (
        ("", NAVY, LOBSTER, NAVY, LOBSTER, CREAM),
        ("-on-dark", CREAM, CORAL, CREAM, LOBSTER, NAVY),
    ):
        colors = [ink] * 5 + [xcol]
        # wordmark alone
        paths, w = word_paths(font, "DriveX", colors, 0, 92)
        body = "".join(f'<path d="{d}" fill="{c}"/>' for d, c in paths)
        write(os.path.join(args.out, f"drivex-wordmark{suffix}.svg"), w + 4, 120, body)
        # horizontal lockup: 160px mark, 36px gap, wordmark
        paths, w = word_paths(font, "DriveX", colors, 196, 118)
        body = glyph_mark(tile, bar, arrow, "scale(0.8)") + "".join(
            f'<path d="{d}" fill="{c}"/>' for d, c in paths)
        write(os.path.join(args.out, f"drivex-lockup{suffix}.svg"), 196 + w + 4, 160, body)


if __name__ == "__main__":
    sys.exit(main())
