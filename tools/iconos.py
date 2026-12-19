#!/usr/bin/env python3
"""Genera todos los íconos (web y Android) a partir de icons/logo.png.

Para cambiar el logo: reemplaza icons/logo.png (cuadrado, fondo negro) y ejecuta
    python3 tools/iconos.py
El flujo de GitHub Actions de Android también lo ejecuta antes de compilar.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'icons' / 'logo.png'
BG = (0, 0, 0)


def boxes(img):
    """Devuelve (caja del logo completo, caja del símbolo sin el texto)."""
    g = img.convert('L').point(lambda v: 255 if v > 40 else 0)
    full = g.getbbox()
    # El símbolo es el primer bloque de filas con contenido; el texto viene después de una franja vacía.
    rows = [g.crop((0, y, g.width, y + 1)).getbbox() is not None for y in range(g.height)]
    top, y, gap = full[1], full[1], 0
    while y < full[3]:
        gap = gap + 1 if not rows[y] else 0
        if gap >= max(8, g.height // 60):
            break
        y += 1
    mark = g.crop((0, top, g.width, y)).getbbox()
    mark = (mark[0], top, mark[2], top + mark[3]) if mark else full
    return full, mark


def square(img, box, size, frac, bg=BG):
    im = img.crop(box)
    s = size * frac / max(im.size)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    out = Image.new('RGB', (size, size), bg)
    out.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return out


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def main():
    img = Image.open(SRC).convert('RGB')
    full, mark = boxes(img)
    ic = ROOT / 'icons'
    # Web e ícono instalable
    save(square(img, full, 512, 0.86), ic / 'logo-512.png')
    save(square(img, full, 1024, 0.86), ic / 'logo-1024.png')
    for n in (192, 512):
        save(square(img, mark, n, 0.72), ic / f'icon-{n}.png')
    save(square(img, mark, 512, 0.56), ic / 'maskable-512.png')
    save(square(img, mark, 180, 0.7), ic / 'apple-touch-icon.png')
    save(square(img, mark, 64, 0.86), ic / 'favicon-64.png')
    save(square(img, mark, 32, 0.92), ic / 'favicon-32.png')
    # Android
    res = ROOT / 'android' / 'app' / 'src' / 'main' / 'res'
    dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for d, k in dens.items():
        save(square(img, mark, round(48 * k), 0.72), res / f'mipmap-{d}' / 'ic_launcher.png')
        # Ícono adaptable: 108 dp, el símbolo dentro de la zona segura de 66 dp.
        save(square(img, mark, round(108 * k), 0.5), res / f'mipmap-{d}' / 'ic_launcher_foreground.png')
    save(square(img, full, 512, 0.8), res / 'drawable' / 'splash.png')
    (res / 'mipmap-anydpi-v26').mkdir(parents=True, exist_ok=True)
    (res / 'mipmap-anydpi-v26' / 'ic_launcher.xml').write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/negro" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
        '</adaptive-icon>\n', encoding='utf-8')
    # Play Store
    play = ROOT / 'play'
    save(square(img, mark, 512, 0.72), play / 'icono-512.png')
    print('Íconos generados. Logo completo', full, 'símbolo', mark)


if __name__ == '__main__':
    main()
