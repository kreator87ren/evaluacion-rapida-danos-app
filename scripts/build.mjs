import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

// 1. Limpiar carpeta dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// 2. Compilar Frontend TypeScript (src/ -> dist/app/)
const tscBin = path.join(
  ROOT,
  'node_modules',
  'typescript',
  'bin',
  'tsc'
);
execFileSync(process.execPath, [tscBin, '-p', path.join(ROOT, 'tsconfig.json')], {
  cwd: ROOT,
  stdio: 'inherit',
});

// 3. Copiar archivos estáticos PWA hacia dist/
const archivos = ['index.html', 'manifest.webmanifest', 'sw.js'];
for (const archivo of archivos) {
  const origen = path.join(ROOT, archivo);
  if (fs.existsSync(origen)) {
    fs.copyFileSync(origen, path.join(DIST, archivo));
  }
}

const carpetas = ['icons', 'assets'];
for (const carpeta of carpetas) {
  const origen = path.join(ROOT, carpeta);
  if (fs.existsSync(origen)) {
    fs.cpSync(origen, path.join(DIST, carpeta), { recursive: true });
  }
}

console.log('Build completado en dist/');
