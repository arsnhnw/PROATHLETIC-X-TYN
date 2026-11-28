"""Crop the TYN concept-deck sheets into seed product images.

Usage: python3 -I scripts/prepare_tyn_assets.py <dir-with-extracted-pdf-images> <out-dir>
The source images come from `pdfimages -j "концепция TYN.pdf"` (c-049..c-052) and
`pdfimages -png -f 8 -l 8` (p8-*). Output is written to public/media/tyn.
These are SEED images only; replace them with real product photography in /admin.
"""
import sys, os
from PIL import Image, ImageFilter, ImageOps

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
W, H = 960, 1200  # 4:5 product frame


def bg_color(im):
    px = [im.getpixel((2, 2)), im.getpixel((im.width - 3, 2)), im.getpixel((2, im.height - 3)), im.getpixel((im.width - 3, im.height - 3))]
    return tuple(sum(p[i] for p in px) // 4 for i in range(3))


def frame(im, name, fill=0.78, bg=None, cover=False):
    im = im.convert("RGB")
    if cover:
        res = ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, 0.3))
    else:
        bg = bg or bg_color(im)
        canvas = Image.new("RGB", (W, H), bg)
        scale = min(W * fill / im.width, H * fill / im.height)
        r = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
        canvas.paste(r, ((W - r.width) // 2, (H - r.height) // 2))
        res = canvas
    res = res.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    res.save(os.path.join(out, name + ".jpg"), quality=86, optimize=True, progressive=True)


g = Image.open(os.path.join(src, "c-049.jpg"))
cols = [0, 192, 380, 569, 758, 947, 1137]
graphic = ["tynyshtyq", "tepe-tendik", "teren", "own-pace", "quiet-energy", "social-club"]
for i, n in enumerate(graphic):
    x0, x1 = cols[i] + 2, cols[i + 1] - 2
    frame(g.crop((x0, 0, x1, 230)), f"graphic-{n}-model", cover=True)
    frame(g.crop((x0, 282, x1, 430)), f"graphic-{n}-flat", fill=0.86)
    frame(g.crop((x0, 434, x1, 548)), f"graphic-{n}-detail", cover=True)
backs = [0, 137, 256, 383, 536, 688, 855, 1010, 1137]
for i in range(8):
    frame(g.crop((backs[i] + 2, 553, backs[i + 1] - 2, 722)), f"graphic-back-{i+1}", cover=True)
# full campaign strip (models row) for editorial use
g.crop((0, 0, 1137, 230)).save(os.path.join(out, "campaign-strip.jpg"), quality=88)
g.save(os.path.join(out, "sheet-graphic.jpg"), quality=88)

b = Image.open(os.path.join(src, "c-050.jpg"))
bcols = [0, 165, 328, 490, 648, 810, 970, 1137]
basic = ["classic", "relaxed", "oversize", "longline", "heavyweight", "raglan", "cropped"]
for i, n in enumerate(basic):
    frame(b.crop((bcols[i] + 2, 85, bcols[i + 1] - 2, 288)), f"basic-{n}", fill=0.84)
details = [(12, 555, 162, 690), (168, 555, 302, 690), (310, 555, 462, 690), (466, 555, 632, 690), (640, 555, 808, 690), (817, 555, 1125, 690)]
for i, box in enumerate(details):
    frame(b.crop(box), f"basic-detail-{i+1}", cover=True)
b.save(os.path.join(out, "sheet-basic.jpg"), quality=88)

c = Image.open(os.path.join(src, "c-051.jpg"))
cons = {
    "two-tone": [(5, 75, 215, 265), (207, 82, 282, 152), (207, 162, 282, 265)],
    "contrast-stitch": [(290, 75, 480, 265), (476, 82, 555, 152), (490, 162, 556, 265)],
    "technical": [(565, 75, 772, 268), (758, 78, 835, 150), (770, 160, 836, 268)],
    "polo": [(848, 70, 1045, 268), (1040, 78, 1118, 150), (1052, 160, 1120, 268)],
    "insert": [(10, 420, 215, 612), (210, 425, 283, 495), (217, 500, 283, 605)],
    "qalyp-zip": [(295, 418, 492, 612), (485, 425, 557, 495), (490, 500, 557, 610)],
    "relief": [(568, 420, 770, 612), (765, 425, 837, 495), (770, 500, 837, 605)],
    "rugby": [(850, 418, 1048, 612), (1045, 425, 1118, 495), (1055, 500, 1120, 610)],
}
for n, boxes in cons.items():
    frame(c.crop(boxes[0]), f"construction-{n}", fill=0.84)
    x0, y0, x1, y1 = boxes[1]
    frame(c.crop((x0 + 6, y0 + 6, x1 - 6, y1 - 6)), f"construction-{n}-alt", cover=True)
    frame(c.crop(boxes[2]), f"construction-{n}-detail", cover=True)
c.save(os.path.join(out, "sheet-construction.jpg"), quality=88)

# Graphic language sheet + mascots (page 8)
s = Image.open(os.path.join(src, "p8-000.png")).convert("RGB")
s.save(os.path.join(out, "graphics-sheet.jpg"), quality=88)
for i, (img, mask) in enumerate([("p8-001", "p8-002"), ("p8-003", "p8-004"), ("p8-005", "p8-006")]):
    im = Image.open(os.path.join(src, img + ".png")).convert("RGB")
    m = Image.open(os.path.join(src, mask + ".png")).convert("L").resize(im.size)
    im.putalpha(m)
    im.save(os.path.join(out, f"mascot-{i+1}.png"), optimize=True)
print("ok")
