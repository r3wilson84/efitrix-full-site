import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const recovered = resolve(project, '../recovery/deployed');
const destination = resolve(project, 'public');
mkdirSync(resolve(destination, 'legacy/assets'), { recursive: true });
mkdirSync(resolve(destination, 'assets'), { recursive: true });
cpSync(resolve(recovered, 'images'), resolve(destination, 'images'), { recursive: true });
cpSync(resolve(recovered, 'assets'), resolve(destination, 'legacy/assets'), { recursive: true });
cpSync(resolve(recovered, 'assets/efitrix-logo.png'), resolve(destination, 'assets/efitrix-logo.png'));
const scriptPath = resolve(destination, 'legacy/assets/index-dvgpcs6u.js');
const script = readFileSync(scriptPath, 'utf8')
  .replaceAll('/assets/EFItrix-logo.png', '/assets/efitrix-logo.png')
  .replaceAll('/images/Fuelpouring.png', '/images/fuelpouring.png');
writeFileSync(scriptPath, script);
