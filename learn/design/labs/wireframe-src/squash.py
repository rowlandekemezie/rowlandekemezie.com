import sys
from PIL import Image
for p in sys.argv[1:]:
    im = Image.open(p).convert("L")
    q = im.quantize(colors=16, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q.save(p, optimize=True, bits=4)
    import os; print(p, im.size, os.path.getsize(p)//1024, "KB")
