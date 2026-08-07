// ============================================================
// Genera los PNG de la PWA a partir de public/icons/icon.svg.
// Ejecutar cuando cambie el icono:  node scripts/generate-icons.mjs
// ============================================================

import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const iconsDir = join(process.cwd(), "public", "icons");
const svg = readFileSync(join(iconsDir, "icon.svg"));

// El SVG mantiene su contenido dentro de la zona segura maskable,
// así que las mismas imágenes sirven para "any" y "maskable".
const outputs = [
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
  // El icono de iOS no admite transparencia en las esquinas: se
  // aplana sobre el propio verde de marca.
  { file: "apple-touch-icon.png", size: 180, flatten: "#15655b" },
];

for (const { file, size, flatten } of outputs) {
  let image = sharp(svg, { density: 300 }).resize(size, size);
  if (flatten) image = image.flatten({ background: flatten });
  await image.png().toFile(join(iconsDir, file));
  console.log(`✓ ${file} (${size}×${size})`);
}
