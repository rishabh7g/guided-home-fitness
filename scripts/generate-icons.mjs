import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const svgSource = readFileSync(resolve(rootDir, 'public/favicon.svg'), 'utf8');
const iconsDir = resolve(rootDir, 'public/icons');

mkdirSync(iconsDir, { recursive: true });

// Opaque square background SVG for iOS apple-touch-icon (iOS rejects/blackens transparent corners)
const opaqueSvgSource = svgSource.replace('rx="96"', 'rx="0"');

const targets = [
  { file: 'apple-touch-icon.png', size: 180, svg: opaqueSvgSource },
  { file: 'pwa-192x192.png', size: 192, svg: svgSource },
  { file: 'pwa-512x512.png', size: 512, svg: svgSource },
];

for (const target of targets) {
  const resvg = new Resvg(target.svg, {
    fitTo: {
      mode: 'width',
      value: target.size,
    },
  });
  const pngBuffer = resvg.render().asPng();
  writeFileSync(resolve(iconsDir, target.file), pngBuffer);
  console.log(`Generated ${target.file} (${pngBuffer.length} bytes)`);
}
