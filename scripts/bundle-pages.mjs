import { readFile, writeFile } from 'node:fs/promises';

const publicDir = new URL('../public/', import.meta.url);
const read = name => readFile(new URL(name, publicDir), 'utf8');
const write = (name, value) => writeFile(new URL(name, publicDir), value);
const page = await read('index.html');
const css = await read('styles.css');
const scriptTag = /^\s*<script defer src="\.\/([a-z0-9-]+\.js)"><\/script>$/gm;
const scripts = await Promise.all([...page.matchAll(scriptTag)].map(([, name]) => read(name)));

if (!scripts.length || scripts.some(script => /<\/script/i.test(script)) || /<\/style/i.test(css)) {
  throw new Error('Gubbtrims startfiler kunde inte bäddas in säkert.');
}

const bundled = page.replace(scriptTag, '')
  .replace('<link rel="stylesheet" href="./styles.css">', () => '<style>\n' + css + '\n</style>')
  .replace('</head>', '  <meta name="gubbtrim-bundled" content="yes">\n</head>')
  .replace('</body>', () => scripts.map(script => '<script>\n' + script + '\n</script>').join('\n') + '\n</body>');

await Promise.all([write('index.html', bundled), write('oppna.html', bundled)]);
