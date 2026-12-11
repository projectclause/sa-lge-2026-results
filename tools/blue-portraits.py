"""Puts portraits on the News Tracker's portrait background: the person in black and white on a light-to-sky-blue gradient.

Each photo is changed in place (same file, format and size), so no page needs to change. The person is cut out with
two rembg models together (isnet-general-use for the outline, u2net_human_seg so white shirts are not taken for
background), turned black and white and set on the gradient. Circle-cropped photos have their body carried down past
the circle's edge; transparent corners on round PNGs stay transparent.

A photo already on the gradient is left alone, so it is safe to run again after adding photos.
Usage: python3 tools/blue-portraits.py PATH...   (files or folders; folders are searched for .jpg, .jpeg, .png, .webp)
       add --force to redo photos that are already blue
Needs: pip install "rembg[cpu]" pillow scipy
"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage
from rembg import remove, new_session

# blue from the top down, so it shows beside the face even in a small, tightly cropped box
TOP, BOTTOM = np.array((193, 213, 226), float), np.array((112, 172, 208), float)
EXTS = {".jpg", ".jpeg", ".png", ".webp"}

def gradient(w, h):
    t = np.linspace(0, 1, h)[:, None, None] ** 0.8  # reaches sky blue a little sooner
    return np.broadcast_to(TOP + (BOTTOM - TOP) * t, (h, w, 3)).copy()

def already_blue(rgb):
    h, w, _ = rgb.shape
    for x, y in ((1, 1), (w - 2, 1)):
        if np.abs(rgb[y, x] - TOP).max() > 12:
            return False
    return np.abs(rgb[h - 2, 1] - BOTTOM).max() < 25 or np.abs(rgb[h - 2, w - 2] - BOTTOM).max() < 25

def circle_crop(gray, alpha):
    """A photo cut to a circle on white: white corners, the disc touching the top and sides."""
    h, w = gray.shape
    if alpha.min() < 250:
        return False
    corners = [gray[1, 1], gray[1, w - 2], gray[h - 2, 1], gray[h - 2, w - 2]]
    edges = [gray[1, w // 2], gray[h // 2, 1], gray[h // 2, w - 2]]
    return min(corners) >= 248 and sum(200 <= e < 246 for e in edges) >= 2 and max(edges) - min(edges) < 8  # the same light grey

def person_mask(flat, sessions):
    return clean(np.maximum(*[np.asarray(remove(flat, session=s, only_mask=True), float) / 255 for s in sessions]))

def clean(m):
    lab, n = ndimage.label(m > 0.5)
    if n > 1:  # keep the person, drop stray blobs
        sizes = ndimage.sum(np.ones_like(m), lab, range(1, n + 1))
        keep = ndimage.binary_dilation(lab == (1 + int(np.argmax(sizes))), iterations=3)
        m = m * keep
    return np.where(ndimage.binary_fill_holes(m > 0.5), np.maximum(m, 1.0 * (m <= 0.5)), m)  # fill enclosed holes (a white collar)

def process(path, sessions, force=False):
    src = ImageOps.exif_transpose(Image.open(path))
    rgba = src.convert("RGBA")
    a = np.asarray(rgba, float)
    alpha = a[..., 3]
    flat_arr = a[..., :3] * (alpha[..., None] / 255) + 255 * (1 - alpha[..., None] / 255)  # on white
    if not force and already_blue(flat_arr):
        return "already blue"
    flat = Image.fromarray(flat_arr.round().astype(np.uint8))
    h, w = flat_arr.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    inside = (xx - (w - 1) / 2) ** 2 + (yy - (h - 1) / 2) ** 2 <= ((min(w, h) / 2) * 0.96) ** 2
    # round PNGs: transparent only outside the circle, so the corners stay transparent; cut-out PNGs get the gradient
    round_png = alpha.min() < 250 and (alpha[inside] < 128).mean() < 0.03
    circle = circle_crop(np.asarray(ImageOps.grayscale(flat), float), alpha)
    if circle:  # paint the white corners the disc's grey, so the cut-out does not take the disc for part of the person
        disc = flat_arr[2, w // 2].copy()
        seg = flat_arr.copy()
        seg[~inside] = disc
        m = person_mask(Image.fromarray(seg.round().astype(np.uint8)), sessions)
        m[(np.abs(flat_arr.mean(2) - disc.mean()) < 12) & (m < 0.98)] = 0  # unsure pixels that are just the disc
        m = clean(m)
        for y in range(int(h * 0.8), h):  # near the bottom the body is solid between its outer edges (white shirts)
            xs = np.where(m[y] > 0.5)[0]
            if len(xs):
                m[y, xs[0]:xs[-1] + 1] = np.maximum(m[y, xs[0]:xs[-1] + 1], 1.0)
    else:
        m = person_mask(flat, sessions)
    gray = np.asarray(ImageOps.autocontrast(ImageOps.grayscale(flat), cutoff=0.5), float)
    if circle:
        m = m * inside  # nothing outside the circle is the person
        for x in range(w):  # below the circle's edge, carry each column of the body straight down
            col = np.where(inside[:, x])[0]
            if not len(col):
                continue
            last = col[-1]
            if last < h - 1 and last > h * 0.6 and m[last, x] > 0.5:
                gray[last + 1:, x] = gray[last, x]
                m[last + 1:, x] = m[last, x]
    m = ndimage.gaussian_filter(np.clip(m, 0, 1), 0.6)[..., None]
    out = gray[..., None] * m + gradient(w, h) * (1 - m)
    out = Image.fromarray(out.round().clip(0, 255).astype(np.uint8))
    ext = path.suffix.lower()
    if ext in (".png", ".webp") and round_png:
        out = out.convert("RGBA")
        out.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    if ext in (".jpg", ".jpeg"):
        out.convert("RGB").save(path, quality=88, optimize=True, progressive=True)
    elif ext == ".webp":
        out.save(path, quality=86, method=6)
    else:
        out.save(path, optimize=True)
    return "blue"

def main():
    args = [x for x in sys.argv[1:] if x != "--force"]
    force = "--force" in sys.argv
    files = []
    for x in args:
        p = pathlib.Path(x)
        files += sorted(f for f in p.rglob("*") if f.suffix.lower() in EXTS) if p.is_dir() else [p]
    sessions = [new_session("isnet-general-use"), new_session("u2net_human_seg")]
    for f in files:
        try:
            print(process(f, sessions, force), f, flush=True)
        except Exception as e:  # one bad file should not stop the run
            print("FAILED", f, e, flush=True)

if __name__ == "__main__":
    main()
