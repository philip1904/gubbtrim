import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const read = name => readFile(join(publicDir, name), 'utf8');
const [page, css, data, personal, training, app, brand, icon] = await Promise.all([
  read('index.html'), read('styles.css'), read('data.js'), read('personal.js'), read('training.js'), read('app.js'),
  readFile(join(publicDir, 'assets/brand.webp')), readFile(join(publicDir, 'assets/icon-192.png')),
]);

const prelude = 'window.GUBBTRIM_STANDALONE = true; window.GUBBTRIM_ASSETS = ' + JSON.stringify({
  'brand.webp': 'data:image/webp;base64,' + brand.toString('base64'),
  'icon-192.png': 'data:image/png;base64,' + icon.toString('base64'),
}) + ';';
const embeddedPage = page
  .replace(/  <link rel="(?:manifest|icon|apple-touch-icon)"[^\n]*\n/g, '')
  .replace('  <link rel="stylesheet" href="./styles.css">', '<style>\n' + css + '\n</style>')
  .replace(/  <script defer[^\n]*\n/g, '')
  .replace('</body>', '<script>\n' + prelude + '\n' + data + '\n' + personal + '\n' + training + '\n' + app + '\n</script>\n</body>');

const destination = process.argv[2] ?? './Gubbtrim_demo.html';
await writeFile(destination, embeddedPage);
