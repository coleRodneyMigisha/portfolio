// Copies the five Pyodide runtime files from node_modules into out/py/ (self-hosted, no CDN).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './content.mjs';

const FILES = ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];

export function copyPyodide(dest) {
  const from = path.join(ROOT, 'node_modules', 'pyodide');
  if (!fs.existsSync(from)) throw new Error('pyodide is not installed: run pnpm install first');
  fs.mkdirSync(dest, { recursive: true });
  const sizes = {};
  let total = 0;
  for (const f of FILES) {
    fs.copyFileSync(path.join(from, f), path.join(dest, f));
    const n = fs.statSync(path.join(dest, f)).size;
    total += n;
    if (!f.endsWith('.js')) sizes[f] = n; // the worker reports progress for the large binary files
  }
  return { total, sizes };
}
