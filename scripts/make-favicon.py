#!/usr/bin/env python3
"""Buat favicon, ikon aplikasi, dan gambar link preview (og.jpg) dari src/icon-source.png (logo M putih di latar hitam).
Jalankan: python3 scripts/make-favicon.py
Sejak v699 logo di header, menu, pop-up (logo-app.png), halaman SEO (logo.jpg), dan watermark tool (logo-malik-tools*.svg) juga logo M. Maskot pemandu.png (lingkaran hitam) juga logo M."""
import pathlib, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent; P = R / 'public'
src = Image.open(R / 'src' / 'icon-source.png').convert('RGB')
a = np.array(src).astype(int); lum = a.sum(axis=2) / 3
ys, xs = np.where(lum > 128); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
mark = src.crop((x0, y0, x1, y1)); mw, mh = mark.size
white = lum[y0:y1, x0:x1] > 128

def tile(size, pad, shape='square', alpha=False):
    s = size * 4
    bg = Image.new('RGBA', (s, s), (0, 0, 0, 255))
    k = s * (1 - 2 * pad) / max(mw, mh)
    m = mark.resize((round(mw * k), round(mh * k)), Image.LANCZOS)
    bg.paste(m.convert('RGBA'), ((s - m.width) // 2, (s - m.height) // 2))
    if shape == 'round':
        mk = Image.new('L', (s, s), 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, s - 1, s - 1), radius=s // 5, fill=255); bg.putalpha(mk)
    if shape == 'circle':
        mk = Image.new('L', (s, s), 0); ImageDraw.Draw(mk).ellipse((0, 0, s - 1, s - 1), fill=255); bg.putalpha(mk)
    out = bg.resize((size, size), Image.LANCZOS)
    return out if alpha else out.convert('RGB')

tile(16, .04).save(P / 'favicon-16.png')
tile(32, .06).save(P / 'favicon-32.png')
tile(256, .08).save(P / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
tile(192, .16).save(P / 'icon-192.png')
tile(512, .16).save(P / 'icon-512.png')
tile(512, .30).save(P / 'icon-maskable-512.png')
tile(180, .16).save(P / 'apple-touch-icon.png')
tile(192, .16).save(P / 'logo-app.png')
tile(256, .16).save(P / 'logo.jpg', quality=95)
tile(256, .24, 'circle', True).save(P / 'pemandu.png')

# vektor (favicon.svg): kontur logo M
cs, _ = cv2.findContours((white * 255).astype('uint8'), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
d = ''
for c in cs:
    ap = cv2.approxPolyDP(c, 1.2, True).reshape(-1, 2)
    if len(ap) >= 3: d += 'M' + ' '.join('%d %d' % (x, y) for x, y in ap) + 'Z'
box, pad = 512, .16
k = box * (1 - 2 * pad) / max(mw, mh); tx = (box - mw * k) / 2; ty = (box - mh * k) / 2
SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#000"/><g transform="translate(%.2f %.2f) scale(%.5f)"><path fill="#fff" fill-rule="evenodd" d="%s"/></g></svg>' % (tx, ty, k, d)
(P / 'logo-malik-tools.svg').write_text(SVG.replace('rx="112"', 'rx="96"').replace('viewBox="0 0 512 512"', 'viewBox="0 0 512 512" width="512" height="512"'))
wk = 252 * (1 - 2 * .16) / max(mw, mh)
(P / 'logo-malik-tools-wordmark.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1117 300" width="1117" height="300"><rect width="1117" height="300" rx="40" fill="#0b0b0d"/><rect x="24" y="24" width="252" height="252" rx="48" fill="#000"/><g transform="translate(24 24)"><g transform="translate(%.2f %.2f) scale(%.5f)"><path fill="#fff" fill-rule="evenodd" d="%s"/></g></g><text x="320" y="176" font-family="Plus Jakarta Sans,Inter,Arial,sans-serif" font-size="108" font-weight="800" fill="#f5f5f6" letter-spacing="-3">Malik Tools</text><rect x="324" y="206" width="84" height="8" rx="4" fill="#e3262e"/></svg>' % ((252 - mw * wk) / 2, (252 - mh * wk) / 2, wk, d))
(P / 'favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#000"/><g transform="translate(%.2f %.2f) scale(%.5f)"><path fill="#fff" fill-rule="evenodd" d="%s"/></g></svg>' % (tx, ty, k, d))

# link preview 1200x630 (digambar 2x lalu diperkecil)
S = 2; W, H = 1200 * S, 630 * S
def font(sz, bold=True):
    f = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf' if bold else '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
    return ImageFont.truetype(f, sz * S)
og = Image.new('RGB', (W, H), (10, 10, 11))
dr = ImageDraw.Draw(og)
dr.text((W // 2, 275 * S), 'Malik Tools', font=font(112), fill=(247, 247, 248), anchor='mm')
dr.rounded_rectangle((W // 2 - 48 * S, 362 * S, W // 2 + 48 * S, 370 * S), radius=4 * S, fill=(161, 161, 170))
dr.text((W // 2, 430 * S), 'Semua yang kamu butuh, satu tempat.', font=font(40, False), fill=(190, 190, 197), anchor='mm')
og.resize((1200, 630), Image.LANCZOS).save(P / 'og.jpg', quality=93, optimize=True)
print('selesai; path svg', len(d), 'byte')

import runpy, os; os.chdir(R); runpy.run_path(str(R / 'scripts' / 'make-favicon-m.py'))
