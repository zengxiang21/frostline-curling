// Frostline Curling hand-in: copy the static game/ and screenshots/ beside
// this file into the output directory and write dossier.json with the kit's
// buildDossier. Runs on Node 22+ with the standard library only.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });

for (const folder of ['game', 'screenshots']) {
  const from = join(here, folder);
  const to = join(outDir, folder);
  if (!existsSync(from)) throw new Error(`Frostline Curling: missing ${folder}/ beside main.ts`);
  if (existsSync(to)) rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Frostline Curling: handed in game/ and screenshots/, wrote dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Frostline Curling: buildDossier refused this entry:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
