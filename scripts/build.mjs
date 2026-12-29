import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

// 1. Compilar TypeScript (src/ -> app/)
const tscBin = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(process.execPath, [tscBin, '-p', path.join(ROOT, 'tsconfig.json')], {
  cwd: ROOT,
  stdio: 'inherit',
});

// 2. Empaquetar @netlify/identity para navegador en app/vendor/netlify-identity.js
const vendorDir = path.join(ROOT, 'app', 'vendor');
fs.mkdirSync(vendorDir, { recursive: true });

await esbuild({
  entryPoints: [path.join(ROOT, 'node_modules', '@netlify', 'identity', 'dist', 'main.js')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  outfile: path.join(vendorDir, 'netlify-identity.js'),
});

// 3. Armar directorio de publicación limpio dist/ (manteniendo netlify/functions fuera del CDN público)
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

for (const archivo of ['index.html', 'manifest.webmanifest', 'sw.js']) {
  const origen = path.join(ROOT, archivo);
  if (fs.existsSync(origen)) {
    fs.copyFileSync(origen, path.join(DIST, archivo));
  }
}

for (const carpeta of ['app', 'icons', 'assets']) {
  const origen = path.join(ROOT, carpeta);
  if (fs.existsSync(origen)) {
    fs.cpSync(origen, path.join(DIST, carpeta), { recursive: true });
  }
}

console.log('Build completado: app/ + app/vendor/netlify-identity.js + dist/');
