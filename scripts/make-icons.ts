// Renders public/icon.svg to the PNG sizes the PWA manifest and iOS need.
import sharp from 'sharp';
import { resolve } from 'node:path';
const pub = resolve(import.meta.dirname, '../public');
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]] as const) {
  await sharp(resolve(pub, 'icon.svg')).resize(size, size).png().toFile(resolve(pub, name));
}
console.log('✓ icons');
