// Sprout Valley — the entry program (Node 22, standard library only).
// It hands the game in: copies this repository's game/ and screenshots/
// beside this file into /output (or $MAKEFUN_OUTPUT_DIR outside the grader),
// then writes /output/dossier.json with buildDossier from the vendored
// make.fun library. The game itself is plain static files under game/ —
// game/index.html and its ES modules, no library, no network request —
// and the screenshots are real renders of that code in a desktop browser.
//
// Run it locally to check the entry before it is submitted:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It must exit 0 and write a dossier under the 1.5 MiB cap; run it twice and
// the dossier bytes must come out identical.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The folder this file lives in, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so a local run refuses exactly what the gate would:
// at most 4 screenshots of 256 KiB, game/ at most 993 files and 48 MiB, and
// no path under game/ longer than 1000 bytes. text_max_bytes is the only cap
// that shapes the dossier's bytes; the rest are refusals.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; its message names the file and
    // the cap it is over. The grader keeps a run's output, so read this on a
    // local run (above) before the entry goes in.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
