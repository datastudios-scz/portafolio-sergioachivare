// Pasa las ilustraciones vectoriales de src/ilustraciones/*.svg a WebP en site/assets/img/.
// Van como imagen y no como <use> porque la escena de la fábrica las repite unas 25 veces:
// así el HTML no carga con miles de nodos y el navegador pinta una sola textura.
// El nombre no termina en -<número>: la limpieza de build.mjs solo borra variantes de capturas.
// Uso: node tools/ilustraciones.mjs
import { readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const src = new URL('../src/ilustraciones/', import.meta.url);
const out = new URL('../site/assets/img/', import.meta.url);
for (const f of (await readdir(src)).filter((n) => n.endsWith('.svg'))) {
  const to = fileURLToPath(new URL(f.replace('.svg', '.webp'), out));
  await sharp(fileURLToPath(new URL(f, src)), { density: 300 }).resize(1000, 625).webp({ quality: 80, effort: 6 }).toFile(to);
  console.log(`${f} → ${(await stat(to)).size / 1024 | 0} KB`);
}
