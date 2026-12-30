import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const read = name => readFile(join(publicDir, name), 'utf8');
const [page, css, data, personal, photos, training, bonus, melt, notifications, app, brand, icon, bonusImage] = await Promise.all([
  read('index.html'), read('styles.css'), read('data.js'), read('personal.js'), read('photos.js'), read('training.js'), read('bonus.js'),
  read('melt.js'), read('notifications.js'), read('app.js'), readFile(join(publicDir, 'assets/brand.webp')),
  readFile(join(publicDir, 'assets/icon-192.png')), readFile(join(publicDir, 'assets/pushup-bonus.webp')),
]);

const meltFiles = await readdir(join(publicDir, 'assets/melt'));
const meltAssets = await Promise.all(meltFiles.filter(name => name.endsWith('.webp')).map(async name => [
  'melt/' + name,
  'data:image/webp;base64,' + (await readFile(join(publicDir, 'assets/melt', name))).toString('base64'),
]));
const prelude = 'window.GUBBTRIM_STANDALONE = true; window.GUBBTRIM_ASSETS = ' + JSON.stringify({
  'brand.webp': 'data:image/webp;base64,' + brand.toString('base64'),
  'icon-192.png': 'data:image/png;base64,' + icon.toString('base64'),
  'pushup-bonus.webp': 'data:image/webp;base64,' + bonusImage.toString('base64'),
  ...Object.fromEntries(meltAssets),
}) + ';';
const embeddedPage = page
  .replace(/  <link rel="(?:manifest|icon|apple-touch-icon)"[^\n]*\n/g, '')
  .replace('  <link rel="stylesheet" href="./styles.css">', '<style>\n' + css + '\n</style>')
  .replace(/  <script defer[^\n]*\n/g, '')
  .replace('</body>', '<script>\n' + prelude + '\n' + data + '\n' + personal + '\n' + photos + '\n' + training + '\n' + bonus + '\n' + melt + '\n' + notifications + '\n' + app + '\n</script>\n</body>');

const destination = process.argv[2] ?? './Gubbtrim_demo.html';
await writeFile(destination, embeddedPage);
