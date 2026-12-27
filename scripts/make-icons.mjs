// Draws every site icon from one mark: the gold square that ends the "NextResearch" wordmark, on the
// deep green of the footer band. Run after changing the mark: node scripts/make-icons.mjs
// Writes src/app/icon.svg (browser tabs), src/app/favicon.ico (16, 32, 48), src/app/apple-icon.png
// (180) and public/icons (192, 512 and a maskable 512 for the web app manifest).
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const GREEN = "#0f5c4a";
const GOLD = "#f0b53f";

// The mark on a 64-unit grid. `rx` rounds the tile a little for browser tabs; phones cut their own
// shape, so their icons are a full square. `scale` shrinks the gold square for the maskable icon,
// whose outer fifth may be cut away. The square sits on whole pixels at 16 and 32, so it stays sharp.
function svg({ rx = 0, scale = 1 } = {}) {
  const side = 20 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${rx}" fill="${GREEN}"/><rect x="32" y="32" width="${side}" height="${side}" fill="${GOLD}"/></svg>`;
}

const png = (markup, size) => sharp(Buffer.from(markup), { density: (72 * size) / 64 * 4 }).resize(size, size).png().toBuffer();

// An .ico file that holds PNG pictures: a 6-byte header, one 16-byte entry per picture, then the pictures.
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size, 0);
    e.writeUInt8(size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

const tab = svg({ rx: 4 });
await writeFile("src/app/icon.svg", tab + "\n");
await writeFile("src/app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tab, size) })))));
await writeFile("src/app/apple-icon.png", await png(svg(), 180));
await writeFile("public/icons/icon-192.png", await png(tab, 192));
await writeFile("public/icons/icon-512.png", await png(tab, 512));
await writeFile("public/icons/icon-maskable-512.png", await png(svg({ scale: 0.8 }), 512));
console.log("icons written");
