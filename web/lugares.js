// Fotos de lugares del Perú para la señal de encuentro: [nombre, archivo en icons/peru, altura del recorte cuadrado (%)].
// El orden debe ser el mismo en los dos teléfonos: no reordenar ni quitar, solo cambiar una foto por otra.
export const LUGARES = [
  ['Machu Picchu', 'machu', 20], ['Huacachina', 'huacachina', 50], ['Misti', 'misti', 20], ['Líneas de Nasca', 'nasca', 30],
  ['Lago Titicaca', 'titicaca', 50], ['Chan Chan', 'chanchan', 80], ['Cañón del Colca', 'colca', 25], ['Kuélap', 'kuelap', 70],
  ['Paracas', 'paracas', 30], ['Vinicunca', 'vinicunca', 25], ['Máncora', 'mancora', 30], ['Catarata Gocta', 'gocta', 30],
  ['Cusco', 'cusco', 10], ['Moray', 'moray', 65], ['Salineras de Maras', 'maras', 50], ['Sacsayhuamán', 'sacsayhuaman', 45],
  ['Ollantaytambo', 'ollantaytambo', 75], ['Laguna Humantay', 'humantay', 30], ['Laguna 69', 'laguna69', 20], ['Santa Catalina', 'santacatalina', 15],
  ['Islas Ballestas', 'ballestas', 65], ['Choquequirao', 'choquequirao', 50], ['Sillustani', 'sillustani', 25], ['Río Amazonas', 'amazonas', 40]
];

// Las reglas de Firebase guardan dos números: "animal" (0 a 11) y "color" (0 a 5), o sea 72 combinaciones.
// Con ellas salen los 24 lugares, cada uno en 3 colores, sin tener que cambiar las reglas.
export const combina = (animal, color) => {
  if (!Number.isInteger(animal) || !Number.isInteger(color) || animal < 0 || animal > 11 || color < 0 || color > 5) return null;
  const n = animal * 6 + color, lugar = n % 24;
  return { lugar, color: (lugar + Math.floor(n / 24) * 2) % 6 };
};
