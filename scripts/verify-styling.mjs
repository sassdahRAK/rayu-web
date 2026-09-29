#!/usr/bin/env node
// Smoke-check the standalone Rayu web app's Tailwind/PostCSS generation.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = (await import(path.join(root, 'tailwind.config.js'))).default;
const result = await postcss([tailwindcss(config)]).process(
  '@tailwind base;@tailwind components;@tailwind utilities;',
  { from: path.join(root, 'app/globals.css') },
);

if (result.css.length < 1000) throw new Error(`Tailwind output unexpectedly small (${result.css.length} bytes).`);
for (const marker of ['bolt-elements', 'max-w-chat', 'transition-theme', 'i-ph:']) {
  if (result.css.includes(marker)) throw new Error(`Standalone web CSS still contains Studio marker: ${marker}`);
}
console.log(`Tailwind generated ${result.css.length} bytes for rayu-web.`);
