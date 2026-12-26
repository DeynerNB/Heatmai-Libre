// Arma www/: copia HTML y CSS, y empaqueta el JS junto con los plugins
import { cp, mkdir, rm } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('www', { recursive: true, force: true });
await mkdir('www/js', { recursive: true });
await cp('src/index.html', 'www/index.html');
await cp('src/css', 'www/css', { recursive: true });
await build({ entryPoints: ['src/js/main.js'], bundle: true, format: 'esm', outfile: 'www/js/main.js', sourcemap: true });
