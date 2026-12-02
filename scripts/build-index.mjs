import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svgDir = path.join(root, 'assets', 'uicons-regular-rounded', 'svg');
const iconsDir = path.join(root, 'assets');
const categoryRules = [
  ['People', /user|users|person|people|face|avatar|profile|team|group/],
  ['Files', /file|folder|document|book|paper|archive|download|upload|copy|clipboard/],
  ['Media', /image|picture|photo|camera|video|music|play|pause|volume|microphone|headset/],
  ['Commerce', /cart|bag|shop|store|money|dollar|credit|bank|wallet|coin|receipt|tag/],
  ['Places', /map|marker|location|pin|globe|world|building|home|house|travel/],
  ['Communication', /mail|envelope|message|chat|comment|phone|call|share|social|bell/],
  ['Actions', /add|edit|trash|delete|check|cross|close|search|settings|filter|sort|refresh|arrow|angle/]
];

const files = fs.readdirSync(svgDir).filter((file) => file.endsWith('.svg')).sort((a, b) => a.localeCompare(b));
const icons = files.map((file) => {
  const name = file.replace(/^fi-rr-/, '').replace(/\.svg$/i, '');
  const category = categoryRules.find(([, pattern]) => pattern.test(name))?.[0] || 'Other';
  const searchTerms = name.replace(/-/g, ' ').split(/\s+/).filter(Boolean);
  return { name, file, category, searchTerms };
});

const cssDir = path.join(root, 'assets', 'uicons-regular-rounded', 'css');
const fontDir = path.join(root, 'assets', 'uicons-regular-rounded', 'webfonts');
const cssFiles = fs.readdirSync(cssDir).filter((name) => fs.statSync(path.join(cssDir, name)).isFile());
const fontFiles = fs.readdirSync(fontDir).filter((name) => fs.statSync(path.join(fontDir, name)).isFile());
const svgBytes = files.reduce((sum, name) => sum + fs.statSync(path.join(svgDir, name)).size, 0);
const cssBytes = cssFiles.reduce((sum, name) => sum + fs.statSync(path.join(cssDir, name)).size, 0);
const fontBytes = fontFiles.reduce((sum, name) => sum + fs.statSync(path.join(fontDir, name)).size, 0);
const totalBytes = svgBytes + cssBytes + fontBytes;
const categories = ['All', ...new Set(icons.map((icon) => icon.category))];
const info = {
  name: 'Flaticon Uicons',
  style: 'Regular Rounded',
  prefix: 'fi-rr',
  count: icons.length,
  svgCount: icons.length,
  cssCount: cssFiles.length,
  webFontCount: fontFiles.length,
  assetBytes: totalBytes,
  svgBytes,
  cssBytes,
  fontBytes,
  attribution: 'Uicons by Flaticon',
  attributionUrl: 'https://www.flaticon.com/uicons'
};

fs.writeFileSync(path.join(iconsDir, 'icons.json'), JSON.stringify({ info, categories, icons }));
console.log(`Indexed ${icons.length} icons, ${cssFiles.length} CSS files, ${fontFiles.length} font files.`);
