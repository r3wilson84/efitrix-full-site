import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const recovered = resolve(project, '../recovery/deployed');
const destination = resolve(project, 'public');

// Only the approved artwork is needed. The archive stays unmodified.
for (const file of [
  'assets/efitrix-logo.png',
  'images/fuelpouring.png',
  'images/banners/about-banner.png',
  'images/banners/dyno-waiver-banner.png',
  'images/banners/emissions-banner.png',
]) {
  const target = resolve(destination, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(resolve(recovered, file), target);
}
