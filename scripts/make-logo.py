# Recorta el sticker (quita fondo y contorno blanco) y genera los iconos de la app.
import numpy as np
from collections import deque
from PIL import Image, ImageFilter

src = Image.open('scripts/logo-source.png').convert('RGB')
a = np.asarray(src).astype(int)
h, w, _ = a.shape
mx, mn = a.max(2), a.min(2)
cand = ((mx - mn) <= 18) & (mn >= 180)   # blanco / gris claro sin color

bg = np.zeros((h, w), bool)
q = deque((y, x) for y in range(h) for x in (0, w - 1)); q.extend((y, x) for x in range(w) for y in (0, h - 1))
while q:
    y, x = q.popleft()
    if 0 <= y < h and 0 <= x < w and cand[y, x] and not bg[y, x]:
        bg[y, x] = True
        q.extend(((y+1, x), (y-1, x), (y, x+1), (y, x-1)))

alpha = Image.fromarray(((~bg) * 255).astype('uint8'))
# Comer 2px de borde para quitar el halo blanco residual y suavizar.
alpha = alpha.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
cut = src.convert('RGBA'); cut.putalpha(alpha)
cut = cut.crop(cut.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
cut.save('scripts/logo-cutout.png')

def icon(size, out):
    bgc = Image.new('RGBA', (size, size), (10, 11, 13, 255))
    k = size * 0.80 / max(cut.size)
    c = cut.resize((round(cut.width * k), round(cut.height * k)), Image.LANCZOS)
    bgc.alpha_composite(c, ((size - c.width) // 2, (size - c.height) // 2))
    bgc.convert('RGB').save(out)

icon(180, 'public/apple-touch-icon.png'); icon(192, 'public/icon-192.png'); icon(512, 'public/icon-512.png')
