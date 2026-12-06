// Converts icon.svg into build/icon.ico (stamped onto the .exe)
// and tools/shortcut-icon.svg into build/shortcut.ico (desktop shortcut only).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'build');

async function makeIco(svgPath, icoFile, pngFile) {
  const svg = fs.readFileSync(svgPath);
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngs = await Promise.all(sizes.map((s) => sharp(svg, { density: 384 }).resize(s, s).png().toBuffer()));
  if (pngFile) fs.writeFileSync(path.join(OUT, pngFile), await sharp(svg, { density: 384 }).resize(512, 512).png().toBuffer());
  fs.writeFileSync(path.join(OUT, icoFile), await pngToIco(pngs));
  console.log('Icon ready: build/' + icoFile);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await makeIco(path.join(ROOT, 'icon.svg'), 'icon.ico', 'icon.png');
  const sc = path.join(__dirname, 'shortcut-icon.svg');
  if (fs.existsSync(sc)) await makeIco(sc, 'shortcut.ico');
})().catch((e) => { console.error('Icon build failed:', e); process.exit(1); });
