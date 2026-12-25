// Escribe un PDF sencillo en el celular, sin enviar nada: texto, líneas, recuadros y una foto JPEG.
// Las medidas van en puntos (A4: 595 x 842) y "y" se cuenta desde arriba.
const W = 595, H = 842;
const ESP = { '–': 150, '—': 151, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '…': 133, '€': 128 };
const bytes = (t) => Uint8Array.from([...String(t)].map((c) => ESP[c] || (c.charCodeAt(0) < 256 && c.length === 1 ? c.charCodeAt(0) : 63)));
const texto = (t) => [...bytes(t)].map((b) => (b === 40 || b === 41 || b === 92 ? '\\' + String.fromCharCode(b) : b < 32 ? ' ' : String.fromCharCode(b))).join('');
const lat = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const n = (x) => String(Math.round(x * 100) / 100);
const color = (h) => [1, 3, 5].map((i) => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
let lienzo = null;
export function ancho(t, tam, negrita) { lienzo = lienzo || document.createElement('canvas').getContext('2d'); lienzo.font = (negrita ? 'bold ' : '') + '100px Helvetica, Arial, sans-serif'; return lienzo.measureText(t).width * tam / 100; }
export function parte(t, tam, max, negrita) {
  const l = []; let x = '';
  String(t).split(/\s+/).forEach((p) => { const y = x ? x + ' ' + p : p; if (x && ancho(y, tam, negrita) > max) { l.push(x); x = p; } else x = y; });
  return x ? l.concat(x) : l;
}

export class Pdf {
  constructor() { this.hojas = []; this.fotos = []; this.hoja(); }
  hoja() { this.o = []; this.ligas = []; this.hojas.push({ o: this.o, ligas: this.ligas }); }
  caja(x, y, w, h, c) { this.o.push(color(c) + ' rg ' + [x, H - y - h, w, h].map(n).join(' ') + ' re f'); }
  linea(pts, c, g = 1) { if (pts.length > 1) this.o.push('1 J 1 j ' + color(c) + ' RG ' + n(g) + ' w ' + pts.map((p, i) => n(p[0]) + ' ' + n(H - p[1]) + (i ? ' l' : ' m')).join(' ') + ' S'); }
  texto(t, x, y, tam = 11, c = '#111111', negrita = false) { this.o.push('BT /' + (negrita ? 'B' : 'R') + ' ' + tam + ' Tf ' + color(c) + ' rg ' + n(x) + ' ' + n(H - y) + ' Td (' + texto(t) + ') Tj ET'); }
  liga(x, y, w, h, url) { this.ligas.push({ r: [x, H - y - h, x + w, H - y], url }); }
  // jpg = { b: Uint8Array, w, h } en píxeles
  foto(jpg, x, y, w, h) { this.fotos.push(jpg); this.o.push('q ' + [w, 0, 0, h, x, H - y - h].map(n).join(' ') + ' cm /F' + this.fotos.length + ' Do Q'); }
  blob(titulo) {
    const obj = [], add = (cab, flujo) => obj.push({ cab, flujo }), k = this.hojas.length, f0 = 6 + k * 2; // 1 catálogo, 2 páginas, 3 y 4 letras, 5 datos
    add('<</Type/Catalog/Pages 2 0 R/Lang(es-PE)>>');
    add('<</Type/Pages/Count ' + k + '/Kids[' + this.hojas.map((_, i) => 6 + i * 2 + ' 0 R').join(' ') + ']>>');
    ['Helvetica', 'Helvetica-Bold'].forEach((f) => add('<</Type/Font/Subtype/Type1/BaseFont/' + f + '/Encoding/WinAnsiEncoding>>'));
    add('<</Title(' + texto(titulo) + ')/Producer(ANAVRIN DRIVE)>>');
    const fotos = this.fotos.map((_, i) => '/F' + (i + 1) + ' ' + (f0 + i) + ' 0 R').join(' ');
    this.hojas.forEach((h, i) => {
      add('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Contents ' + (7 + i * 2) + ' 0 R/Resources<</Font<</R 3 0 R/B 4 0 R>>/XObject<<' + fotos + '>>>>'
        + (h.ligas.length ? '/Annots[' + h.ligas.map((l) => '<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[' + l.r.map(n).join(' ') + ']/A<</S/URI/URI(' + texto(l.url) + ')>>>>').join('') + ']' : '') + '>>');
      const c = lat(h.o.join('\n')); add('<</Length ' + c.length + '>>', c);
    });
    this.fotos.forEach((f) => add('<</Type/XObject/Subtype/Image/Width ' + f.w + '/Height ' + f.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + f.b.length + '>>', f.b));
    const partes = [lat('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], pos = []; let largo = partes[0].length; const pon = (b) => { partes.push(b); largo += b.length; };
    obj.forEach((x, i) => { pos.push(largo); pon(lat(i + 1 + ' 0 obj\n' + x.cab + '\n')); if (x.flujo) { pon(lat('stream\n')); pon(x.flujo); pon(lat('\nendstream\n')); } pon(lat('endobj\n')); });
    const xref = largo; pon(lat('xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n' + pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size ' + (obj.length + 1) + '/Root 1 0 R/Info 5 0 R>>\nstartxref\n' + xref + '\n%%EOF'));
    return new Blob(partes, { type: 'application/pdf' });
  }
}
