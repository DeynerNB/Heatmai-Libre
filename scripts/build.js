// Arma www/: copia HTML, CSS, imágenes y fuente, y empaqueta el JS con los plugins
import { cp, mkdir, rm } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('www', { recursive: true, force: true });
await mkdir('www/js', { recursive: true });
await cp('src/index.html', 'www/index.html');
await cp('src/css', 'www/css', { recursive: true });
await cp('src/img', 'www/img', { recursive: true });
for (const set of ['latin', 'latin-ext']) {
  const file = `montserrat-${set}-500-normal.woff2`;
  await cp(`node_modules/@fontsource/montserrat/files/${file}`, `www/fonts/${file}`);
}
await build({
  entryPoints: ['src/js/main.js'], bundle: true, format: 'esm', outfile: 'www/js/main.js',
  loader: { '.svg': 'text' }, sourcemap: true,
});
