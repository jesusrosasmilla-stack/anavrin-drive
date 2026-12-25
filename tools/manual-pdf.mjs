// Rehace manual/Manual-ANAVRIN-DRIVE.pdf con los mismos textos y capturas que muestra la app.
// Uso: npm run manual   (necesita Playwright con Chromium)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
// Se lee con esbuild porque es el mismo archivo que se empaqueta para la app.
const { outputFiles } = await build({ entryPoints: [RAIZ + 'web/manual-datos.js'], bundle: true, format: 'esm', write: false });
const { BASICO, CAPITULOS } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

const b64 = (f, tipo) => `data:${tipo};base64,` + readFileSync(RAIZ + f).toString('base64');
const seguro = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<b>$1</b>');
const lista = (l) => '<ol>' + l.map((p) => `<li><span>${seguro(p)}</span></li>`).join('') + '</ol>';

const hojas = [], indice = [];
const hoja = (html, clase = '') => hojas.push(`<section class="${clase}">${html}${clase === 'tapa' ? '' : `<footer><span>Manual de ANAVRIN DRIVE</span><span>${hojas.length + 1}</span></footer>`}</section>`);
const tema = (t) => `<article class="${t.tabla ? 'alto' : ''}"><div class="fotos">${Array.from({ length: t.fotos }, (_, i) => `<img src="${b64(`manual/${t.id}-${i + 1}.webp`, 'image/webp')}">`).join('')}</div>
<div class="txt"><h2>${t.titulo}</h2><h3>Para qué sirve</h3><p>${seguro(t.para)}</p>${t.pasos ? '<h3>Cómo se usa</h3>' + lista(t.pasos) : ''}${t.tabla ? '<table>' + t.tabla.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('') + '</table>' : ''}${t.ojo ? `<p class="ojo"><b>Ten en cuenta:</b> ${seguro(t.ojo)}</p>` : ''}</div></article>`;

const fecha = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'America/Lima' }).format(new Date());
hoja(`<img class="logo" src="${b64('icons/logo-1024.png', 'image/png')}"><h1>Manual<br>de uso</h1><p>Todas las funciones de la app, para qué sirve cada una y cómo se usa.</p><small>${fecha[0].toUpperCase() + fecha.slice(1)}</small>`, 'tapa');
hojas.push(''); // el índice se llena al final, cuando ya se sabe cada página
hoja(`<h1>Lo básico en una página</h1><div class="dos"><div><h2>Si eres pasajero</h2>${lista(BASICO.pasajero)}</div><div><h2>Si eres conductor</h2>${lista(BASICO.conductor)}</div></div>
<div class="emergencia"><h2>Si hay una emergencia</h2><p><b>Policía: 105. SAMU: 106.</b> Llama primero. La app tiene botones para los dos.</p><p>Durante el viaje, el pasajero también puede tocar <b>Seguridad</b> y <b>Enviar alerta SOS</b>. ANAVRIN recibe la alerta con su ubicación, pero puede tardar en verla.</p></div>
<h2>Cómo leer este manual</h2><p>Cada función explica para qué sirve y cómo se usa, con una captura de la app. Los nombres, placas, precios y rutas de las capturas son ejemplos. También puedes leerlo dentro de la app, en Cuenta, Manual de uso.</p>`);
CAPITULOS.forEach((c, n) => {
  const nombre = `${n + 1}. ${c.titulo}`, cap = { nombre, pag: hojas.length + 1, temas: [] }; indice.push(cap);
  for (let i = 0, primera = true; i < c.temas.length; primera = false) {
    const t = c.temas[i], sola = t.tabla || !c.temas[i + 1] || c.temas[i + 1].tabla, van = c.temas.slice(i, i + (sola ? 1 : 2)); i += van.length;
    van.forEach((x) => cap.temas.push([x.titulo, hojas.length + 1]));
    hoja((primera ? `<header class="cap"><h1>${nombre}</h1><p>${c.sub}</p></header>` : `<header>${nombre}</header>`) + `<div class="temas">${van.map(tema).join('')}</div>`);
  }
});
const linea = (t, p) => `<div class="li"><span>${t}</span><span>${p}</span></div>`;
hojas[1] = `<section><h1>Contenido</h1><div class="indice">${indice.map((c) => `<div class="g"><b>${linea(c.nombre, c.pag)}</b>${c.temas.map(([t, p]) => linea(t, p)).join('')}</div>`).join('')}</div><footer><span>Manual de ANAVRIN DRIVE</span><span>2</span></footer></section>`;

const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Manual de ANAVRIN DRIVE</title><style>
@font-face{font-family:Inter;src:url(${b64('vendor/fonts/inter-opsz.woff2', 'font/woff2')});font-weight:100 900}
@page{size:A4;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact}body{margin:0;font:13.5px/1.5 Inter,sans-serif;color:#1a1a1a}
section{position:relative;width:210mm;height:296.8mm;padding:16mm 17mm 18mm;break-after:page;overflow:hidden;display:flex;flex-direction:column}section:last-child{break-after:auto}
h1{margin:0 0 7mm;font-size:27px;letter-spacing:-.02em;line-height:1.2}h2{margin:0;font-size:19px;letter-spacing:-.01em;line-height:1.25}h3{margin:9px 0 1px;font-size:13px;color:#8a6420}p{margin:0}
footer{position:absolute;left:17mm;right:17mm;bottom:9mm;display:flex;justify-content:space-between;font-size:11px;color:#6b6b70}
header{border-bottom:1px solid #d9b97e;padding-bottom:7px;font-size:12px;color:#6b6b70}
header.cap{margin:-16mm -17mm 0;padding:11mm 17mm 9mm;background:#0b0b0c;color:#d6d6db;border-bottom:2px solid #d9b97e;font-size:14px}.cap h1{margin:0 0 3px;color:#d9b97e}
.temas{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly}
article{display:flex;gap:8mm;align-items:center}.fotos{display:flex;gap:3mm;flex:none}.fotos img{width:47mm;border-radius:4mm;border:.3mm solid #ddd;align-self:center}.alto .fotos img{width:60mm}.txt{flex:1;min-width:0}
ol{margin:0;padding:0;list-style:none;counter-reset:n}li{counter-increment:n;display:flex;gap:7px;margin-top:3px}li:before{content:counter(n) '.';font-weight:700;color:#8a6420;flex:none}
.ojo{margin-top:11px;background:#faf3e3;border-radius:2.5mm;padding:8px 11px;font-size:12.5px}
table{border-collapse:collapse;width:100%;margin-top:9px}th,td{text-align:left;vertical-align:top;padding:6px 6px 6px 0;border-bottom:1px solid #e3e3e6}th{width:36%}
.dos{display:grid;grid-template-columns:1fr 1fr;gap:10mm}.dos ol{margin-top:8px}.emergencia{margin:9mm 0;background:#0b0b0c;color:#fff;border-radius:4mm;padding:6mm 7mm}.emergencia h2{color:#d9b97e;margin-bottom:5px}.emergencia p+p{margin-top:6px}
.indice{columns:2;column-gap:12mm;font-size:12.5px}.g{break-inside:avoid;margin-bottom:5mm}.g>b{display:block;border-bottom:1px solid #d9b97e;font-size:14px;margin-bottom:3px}.li{display:flex;justify-content:space-between;padding:1.8px 0}
.tapa{background:#000;color:#fff;justify-content:center}.tapa .logo{width:92mm;margin:0 0 16mm -8mm}.tapa h1{font-size:62px;line-height:1.02;color:#d9b97e;margin:0 0 7mm}.tapa p{font-size:20px;max-width:120mm}.tapa small{position:absolute;bottom:17mm;font-size:14px;color:#a9a9b0}
</style>${hojas.join('')}</html>`;

const nav = await chromium.launch(), p = await nav.newPage();
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
// Chromium guarda los WebP sin comprimir dentro del PDF: como JPEG pesa mucho menos.
await p.evaluate(() => Promise.all([...document.querySelectorAll('.fotos img')].map(async (i) => {
  await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); i.src = c.toDataURL('image/jpeg', 0.82); await i.decode();
})));
// Ninguna página puede cortar su contenido.
const cortadas = await p.evaluate(() => [...document.querySelectorAll('section')].flatMap((s, i) => { const f = s.querySelector('footer'); const y = f ? f.getBoundingClientRect().top : s.getBoundingClientRect().bottom; return [...s.querySelectorAll('article,.g,p,ol')].some((e) => e.getBoundingClientRect().bottom > y) ? [i + 1] : []; }));
if (cortadas.length) throw new Error('No entra el contenido en las páginas ' + cortadas.join(', '));
await p.pdf({ path: RAIZ + 'manual/Manual-ANAVRIN-DRIVE.pdf', preferCSSPageSize: true, printBackground: true });
await nav.close(); console.log('PDF listo:', hojas.length, 'páginas');
