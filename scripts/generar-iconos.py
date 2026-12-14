# Genera los íconos de la app a partir de datos/logo-jvg-original.png (logo sobre fondo blanco).
# Quita el blanco de afuera (no el del pergamino) y pone el logo sobre el fondo de la app.
# Uso: python3 scripts/generar-iconos.py
from collections import deque

from PIL import Image, ImageDraw, ImageFilter

FONDO = (22, 25, 34, 255)  # fondo de la app, paleta Medianoche (--bg)


def es_fondo(px):
    # blanco del fondo y la sombra gris del logo (grises sin color; el marrón del pergamino no entra)
    r, g, b = px[:3]
    return min(r, g, b) > 120 and max(r, g, b) - min(r, g, b) < 14


def sin_fondo_blanco(img):
    """Borra el blanco/gris claro conectado al borde (relleno por inundación) con bordes suavizados."""
    w, h = img.size
    px = img.load()
    fondo = Image.new('L', (w, h), 0)
    fm = fondo.load()
    cola = deque((x, y) for x in range(w) for y in (0, h - 1))
    cola.extend((x, y) for y in range(h) for x in (0, w - 1))
    while cola:
        x, y = cola.popleft()
        if fm[x, y] or not es_fondo(px[x, y]):
            continue
        fm[x, y] = 255
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not fm[nx, ny]:
                cola.append((nx, ny))

    alfa = fondo.point(lambda v: 255 - v).filter(ImageFilter.GaussianBlur(0.8))
    out = img.copy()
    op, am = out.load(), alfa.load()
    for y in range(h):
        for x in range(w):
            a = am[x, y]
            r, g, b, _ = px[x, y]
            if a == 0:
                op[x, y] = (0, 0, 0, 0)
            elif a < 255:
                # quitar el halo blanco del borde semitransparente
                k = a / 255
                op[x, y] = tuple(max(0, min(255, round((c - 255 * (1 - k)) / k))) for c in (r, g, b)) + (a,)
            else:
                op[x, y] = (r, g, b, 255)
    return out.crop(out.getbbox())


logo = sin_fondo_blanco(Image.open('datos/logo-jvg-original.png').convert('RGBA'))


def icono(size, escala, redondeo):
    s = size * 4
    mask = Image.new('L', (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * redondeo), fill=255)
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    img.paste(Image.new('RGBA', (s, s), FONDO), (0, 0), mask)
    w, h = logo.size
    f = s * escala / max(w, h)
    l = logo.resize((round(w * f), round(h * f)), Image.LANCZOS)
    img.alpha_composite(l, ((s - l.width) // 2, (s - l.height) // 2))
    return img.resize((size, size), Image.LANCZOS)


icono(512, 0.82, 0.22).save('public/icon-512.png', optimize=True)
icono(192, 0.82, 0.22).save('public/icon-192.png', optimize=True)
icono(512, 0.64, 0).save('public/icon-maskable-512.png', optimize=True)
icono(180, 0.8, 0).convert('RGB').save('public/apple-touch-icon.png', optimize=True)
icono(64, 0.9, 0.2).save('public/favicon.png', optimize=True)
icono(192, 0.82, 0.22).save('src/assets/logo-jvg.png', optimize=True)  # logo del encabezado
