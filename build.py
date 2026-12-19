#!/usr/bin/env python3
"""Genera index.html (web autónoma) a partir de los diseños src/*.dc.html.

Uso: python3 build.py
Cada vez que el prototipo cambie, copia los .dc.html nuevos a src/ y vuelve a ejecutar.
"""
import re
from pathlib import Path

ROOT = Path(__file__).parent
APPS = [
    ("pasajero", "Pasajero", ROOT / "src" / "Main.dc.html"),
    ("conductor", "Conductor", ROOT / "src" / "Conductor.dc.html"),
]


def extract(path):
    text = path.read_text(encoding="utf-8")
    xdc = re.search(r"<x-dc>(.*)</x-dc>", text, re.S).group(1)
    helmet = re.search(r"<helmet>(.*?)</helmet>", xdc, re.S)
    styles = re.findall(r"<style>(.*?)</style>", helmet.group(1), re.S) if helmet else []
    body = re.sub(r"<helmet>.*?</helmet>", "", xdc, flags=re.S).strip()
    script = re.search(r"<script type=\"text/x-dc\"[^>]*>(.*?)</script>", text, re.S).group(1)
    return body, styles, script


def main():
    templates, scripts = [], []
    for key, label, path in APPS:
        body, styles, script = extract(path)
        extra = "\n".join(re.sub(r"body\{[^}]*\}|a\{[^}]*\}a:hover\{[^}]*\}", "", st) for st in styles)
        templates.append(f'<style>{extra}</style><template id="tpl-{key}">{body}</template>')
        scripts.append(
            f"APPS[{key!r}] = (function(){{ {script}\n return Component; }})();"
        )
    import time, json
    version = time.strftime("%Y%m%d%H%M%S")
    (ROOT / "version.json").write_text(json.dumps({"version": version}), encoding="utf-8")
    shell = (ROOT / "shell.html").read_text(encoding="utf-8").replace("__VERSION__", version)
    out = shell.replace("<!--TEMPLATES-->", "\n".join(templates)).replace(
        "/*COMPONENTS*/", "\n".join(scripts)
    )
    (ROOT / "index.html").write_text(out, encoding="utf-8")
    print("index.html generado,", len(out), "bytes")


if __name__ == "__main__":
    main()
