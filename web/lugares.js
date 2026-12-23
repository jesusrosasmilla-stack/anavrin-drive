// Lugares del Perú para la señal de encuentro: [nombre, dibujo]. Dibujos en blanco sobre 100 x 100, para verse bien sobre cualquier color.
// El orden no se cambia: cada viaje guarda la posición (0 a 11) y los dos celulares deben ver el mismo lugar.
const linea = (d, w = 6) => '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
const forma = (d, o = 1) => '<path d="' + d + '" fill="#fff" fill-opacity="' + o + '"/>';
const punto = (x, y, r, o = 1) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity="' + o + '"/>';
const palmera = (x, y, h) => linea('M' + x + ' ' + y + 'q3 ' + -h / 2 + ' 0 ' + -h, 4) + linea(['-13 5', '13 5', '-10 -5', '10 -5'].map((p) => { const [a, b] = p.split(' ').map(Number); return 'M' + x + ' ' + (y - h) + 'q' + a / 2 + ' ' + (b - 6) + ' ' + a + ' ' + b; }).join(''), 4);

export const LUGARES = [
  ['Machu Picchu', forma('M22 72C38 62 44 22 55 10C66 20 68 44 80 58L94 72Z', 0.5) + forma('M6 72L17 56L30 72Z', 0.5)
    + forma('M10 62h12v-6l7-7l7 7v6h9v8H10z') + forma('M56 70V58l8-8l8 8v12z') + forma('M4 74h92v6H4z') + forma('M10 83h80v5H10z', 0.85) + forma('M18 91h64v5H18z', 0.7)],
  ['Huacachina', forma('M2 62C18 56 26 30 40 26C50 40 60 44 70 36C80 44 88 58 98 62Z', 0.45) + '<ellipse cx="50" cy="78" rx="46" ry="15" fill="#fff"/>'
    + palmera(20, 70, 34) + palmera(80, 70, 28) + punto(66, 16, 7)],
  ['Misti', forma('M2 90C24 78 34 48 42 28H58C66 48 76 78 98 90Z', 0.5) + forma('M42 28H58L68 53L60 47L54 57L48 47L40 56L33 50Z') + linea('M50 20c-8-6 6-8 0-15', 5)],
  ['Nasca', linea('M50 30V4M44 38Q44 30 50 30T56 38M44 38L8 22L42 46L4 40L42 54L10 58L44 62M56 38L92 22L58 46L96 40L58 54L90 58L56 62M44 62L34 94L46 72L50 97L54 72L66 94L56 62', 4.5)],
  ['Titicaca', forma('M4 62C14 66 22 72 28 74H72C78 72 86 66 96 62C94 78 84 86 74 86H26C16 86 6 78 4 62Z') + linea('M50 74V12', 5) + forma('M54 14L82 62H54Z') + forma('M46 22L24 62H46Z', 0.6) + linea('M8 95q7-5 14 0t14 0t14 0t14 0t14 0t14 0', 4)],
  ['Chan Chan', forma('M4 94V34h10V24h10V14h12v10h10v10h8V24h10V14h12v10h10v10h10v60z', 0.35)
    + linea('M14 65L32 47L68 83L86 65L68 47L32 83ZM50 47L68 65L50 83L32 65Z', 5)],
  ['Colca', forma('M2 96V56L20 62L30 80L42 96Z', 0.6) + forma('M98 96V50L80 58L70 78L58 96Z', 0.6)
    + forma('M50 28C54 22 60 22 62 26L58 30C72 22 86 20 98 24C94 30 88 32 86 38C80 38 78 42 74 44C68 44 62 46 58 48L54 60L50 56L46 60L42 48C38 46 32 44 26 44C22 42 20 38 14 38C12 32 6 30 2 24C14 20 30 22 44 32Z')],
  ['Kuélap', forma('M50 4L88 48H12Z') + forma('M20 52H80V90H60V68H40V90H20Z', 0.65) + forma('M6 90h88v6H6z')],
  ['Paracas', linea('M50 94V12M22 60H78M22 60V24M78 60V24M50 40', 7) + linea('M40 20L50 8L60 20M12 32L22 20L32 32M68 32L78 20L88 32M36 94H64M36 78H64', 6)],
  ['Vinicunca', '<clipPath id="v"><path d="M0 92V66C14 58 26 28 44 18C56 12 62 34 74 44C84 52 92 56 100 70V92Z"/></clipPath><g clip-path="url(#v)">' + forma('M0 0H100V100H0Z', 0.35)
    + linea('M-6 112C20 96 34 60 46 10M16 112C36 92 48 60 52 10M40 112C54 90 60 60 58 10M66 112C72 92 74 66 66 20M92 112C92 94 88 72 78 36', 9) + '</g>' + punto(86, 20, 7)],
  ['Máncora', forma('M4 88C6 44 30 14 62 16C82 18 94 34 90 50C84 38 70 36 62 44C52 56 62 74 96 76V88Z') + linea('M6 97H94', 5) + punto(88, 14, 7, 0.7)],
  ['Gocta', forma('M2 10H40V84H2Z', 0.45) + forma('M98 10H60V84H98Z', 0.45) + linea('M44 12V72M50 12V76M56 12V72', 4.5) + forma('M8 94C10 82 24 82 30 86C34 74 44 74 50 78C56 74 66 74 70 86C76 82 90 82 92 94Z')],
];
const svg = (d) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + d + '</svg>';
export const dibujo = (d) => 'data:image/svg+xml,' + encodeURIComponent(svg(d));
