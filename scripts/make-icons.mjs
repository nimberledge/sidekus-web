// Generates the PWA icons (pure Node, no image libraries): node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

function png(size) {
  const BG = [29, 35, 48];
  const FG = [236, 240, 247];
  const ACC = [110, 165, 255];
  const raw = Buffer.alloc((size * 4 + 1) * size);
  // 3x3 grid occupying the central 56% (inside the maskable safe zone), with one accent cell.
  const g0 = size * 0.22;
  const g1 = size * 0.78;
  const cell = (g1 - g0) / 3;
  const thick = Math.max(2, size * 0.022);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let col = BG;
      if (x >= g0 && x <= g1 && y >= g0 && y <= g1) {
        const fx = (x - g0) / cell;
        const fy = (y - g0) / cell;
        if (Math.floor(fx) === 1 && Math.floor(fy) === 1 && x < g1 && y < g1) col = ACC;
        const nearLine = (f) => Math.abs(f - Math.round(f)) * cell < thick;
        if (nearLine(fx) || nearLine(fy)) col = FG;
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = col[0];
      raw[o + 1] = col[1];
      raw[o + 2] = col[2];
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync(join(out, 'icon-192.png'), png(192));
writeFileSync(join(out, 'icon-512.png'), png(512));
writeFileSync(join(out, 'apple-touch-icon.png'), png(180));
writeFileSync(
  join(out, 'icon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="18" fill="#1d2330"/><rect x="40" y="40" width="20" height="20" fill="#6ea5ff"/><path d="M22 22h56v56H22zM40.7 22v56M59.3 22v56M22 40.7h56M22 59.3h56" fill="none" stroke="#ecf0f7" stroke-width="2.2"/></svg>\n`,
);
console.log('icons written to', out);
