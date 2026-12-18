// Generates PWA / iOS icons from an inline SVG. Run: node scripts/make-icons.mjs
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const glyph = (s) => `
  <g transform="translate(${s * 0.5} ${s * 0.5})">
    <rect x="${-s * 0.27}" y="${-s * 0.19}" width="${s * 0.54}" height="${s * 0.38}" rx="${s * 0.07}" fill="#fff"/>
    <rect x="${-s * 0.27}" y="${-s * 0.10}" width="${s * 0.54}" height="${s * 0.065}" fill="#1FA855" opacity="0.9"/>
    <circle cx="${s * 0.15}" cy="${s * 0.08}" r="${s * 0.045}" fill="#1FA855"/>
  </g>`;

const svg = (s, rounded) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4CD964"/>
      <stop offset="1" stop-color="#1FA855"/>
    </linearGradient>
  </defs>
  <rect width="${s}" height="${s}" rx="${rounded ? s * 0.225 : 0}" fill="url(#g)"/>
  ${glyph(s)}
</svg>`;

const out = async (name, s, rounded) => {
  await sharp(Buffer.from(svg(s, rounded))).png().toFile(`public/icons/${name}`);
};

await out('apple-touch-icon.png', 180, false);
await out('icon-192.png', 192, true);
await out('icon-512.png', 512, true);
await out('icon-maskable-512.png', 512, false);
writeFileSync('public/icons/favicon.svg', svg(64, true).trim());
console.log('icons written');
