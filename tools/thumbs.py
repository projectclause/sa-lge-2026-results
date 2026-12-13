#!/usr/bin/env python3
"""Small copies of the people photos for the places that show them as little circles (56-64 px on screen).

Each photo under the folders below gets assets/th/<same path>.webp, at most 192 px on its longest side.
Pages ask for the small copy through thumb() in js/speed.js; when one is missing (a photo added since this
last ran) the page quietly falls back to the full photo. Run it again after adding photos:
    python3 tools/thumbs.py
"""
import os
from PIL import Image

DIRS = ['journalists', 'journalists-cream', 'mayors', 'issues', 'presidency', 'presidential-brief', 'gnu',
        'sections', 'faces', 'mayors-tracker', 'madlanga', 'saffa-people', 'news-tracker-blue']
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
made = 0
for d in DIRS:
    for root, _, files in os.walk(os.path.join(ROOT, 'assets', d)):
        for f in files:
            if not f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                continue
            src = os.path.join(root, f)
            out = os.path.join(ROOT, 'assets', 'th', os.path.relpath(src, os.path.join(ROOT, 'assets')) + '.webp')
            if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
                continue
            try:
                im = Image.open(src); im.load()
            except Exception:
                continue
            os.makedirs(os.path.dirname(out), exist_ok=True)
            im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
            im.thumbnail((192, 192), Image.LANCZOS)
            im.save(out, 'WEBP', quality=80, method=6)
            made += 1
print(f'thumbs: {made} made')
