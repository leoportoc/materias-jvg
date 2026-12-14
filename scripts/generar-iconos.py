# Genera los íconos de la app a partir de datos/logo-jvg.png
# Uso: python3 scripts/generar-iconos.py
from PIL import Image, ImageDraw

FONDO = (22, 25, 34, 255)  # azul pizarra de la app (--bg)


def sin_negro(img):
    """Vuelve transparente el fondo negro conservando los bordes suaves (des-multiplica sobre negro)."""
    datos = []
    pixeles = img.get_flattened_data() if hasattr(img, 'get_flattened_data') else img.getdata()
    for r, g, b, a in pixeles:
        alfa = max(r, g, b)
        if alfa == 0:
            datos.append((0, 0, 0, 0))
        else:
            datos.append((r * 255 // alfa, g * 255 // alfa, b * 255 // alfa, alfa * a // 255))
    out = Image.new('RGBA', img.size)
    out.putdata(datos)
    return out


logo = Image.open('datos/logo-jvg.png').convert('RGBA')
logo = sin_negro(logo.crop(logo.convert('L').point(lambda v: 255 if v > 18 else 0).getbbox()))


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


icono(512, 0.84, 0.22).save('public/icon-512.png', optimize=True)
icono(192, 0.84, 0.22).save('public/icon-192.png', optimize=True)
icono(512, 0.66, 0).save('public/icon-maskable-512.png', optimize=True)
icono(180, 0.8, 0).convert('RGB').save('public/apple-touch-icon.png', optimize=True)
icono(64, 0.92, 0.2).save('public/favicon.png', optimize=True)
