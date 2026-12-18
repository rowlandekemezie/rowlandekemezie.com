"""Build the three WOFF2 files in final/fonts/.

Sources (SIL OFL; licences copied next to the output):
  Source Serif 4 variable, Adobe build (roman and italic TTF), axes wght 300-700, opsz 8-60.
  IBM Plex Mono 400, Latin (fontsource 5.3.2), already a WOFF2.
Usage: python3 build-fonts.py <ss-Roman.ttf> <ss-Italic.ttf> <plex-mono-400.woff2> <outdir>

What it does: pins the optical-size axis at 18 (body size) so one file serves every size,
keeps the weight axis, keeps only the OpenType features the CSS uses, and keeps only the
characters the pages use.
"""
import io
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

roman, italic, mono, out = sys.argv[1:5]

TEXT_UNI = (
    list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) +
    [0x131, 0x141, 0x142, 0x152, 0x153, 0x160, 0x161, 0x17D, 0x17E, 0x107, 0x10D, 0x11B, 0x159, 0x15B, 0x17A, 0x17C] +
    list(range(0x2010, 0x2028)) + list(range(0x2030, 0x203B)) + [0x2044, 0x20AC] +
    [0x2070, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078, 0x2079] + list(range(0x2080, 0x208A)) +
    [0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x221A, 0x221E, 0x2248, 0x2260, 0x2264, 0x2265, 0x00D7, 0x2032, 0x2033, 0x2713, 0x2022, 0x25CF, 0x25CB] +
    [0x391 + i for i in range(25)] + [0x3B1 + i for i in range(25)]
)
FEATURES = ["kern", "liga", "smcp", "c2sc", "onum", "lnum", "pnum", "tnum", "case", "ccmp", "locl", "mark", "mkmk"]

def build(src, dst, unicodes, opsz=18):
    f = TTFont(src)
    f = instancer.instantiateVariableFont(f, {"opsz": opsz})
    buf = io.BytesIO(); f.save(buf); buf.seek(0); f = TTFont(buf)  # reload so the subsetter sees plain tables
    opts = subset.Options()
    opts.layout_features = FEATURES
    opts.flavor = "woff2"
    opts.name_IDs = [1, 2, 3, 4, 6]
    opts.notdef_outline = True
    opts.hinting = False
    opts.desubroutinize = True
    s = subset.Subsetter(opts)
    s.populate(unicodes=unicodes)
    s.subset(f)
    f.flavor = "woff2"
    f.save(dst)

build(roman, f"{out}/SourceSerif4-Roman.woff2", TEXT_UNI)
build(italic, f"{out}/SourceSerif4-Italic.woff2", TEXT_UNI)

m = TTFont(mono)
opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = ["kern", "ccmp"]; opts.hinting = False
opts.name_IDs = [1, 2, 3, 4, 6]
s = subset.Subsetter(opts)
s.populate(unicodes=list(range(0x20, 0x7F)) + [0xA0, 0xB7, 0xD7, 0x2212, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2190, 0x2191, 0x2192, 0x2193])
s.subset(m)
m.flavor = "woff2"
m.save(f"{out}/PlexMono-400.woff2")
