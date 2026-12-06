// The Last Lantern — the hand-in program (Node 22+, standard library only).
//
// It copies this repository's game/ and screenshots/ into the output directory
// and writes dossier.json there with buildDossier from vendor/makefun-game.ts,
// the kit's library, copied unchanged. The grader runs this program twice in a
// sandbox with no network, and both runs must write the same bytes — so nothing
// here reads the clock, the network, or anything outside this directory.
//
// Run it locally the same way:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the bounty scores by: 4 screenshots at most, each at most 256 KiB;
// game/ at most 993 files and directories and 48 MiB; dossier text at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
copyInputs(out);

function copyInputs(outDir) {
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

try {
  // buildDossier returns the dossier's bytes; decode them to count the screenshots.
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  reportDossier(dossier);
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; the message names the file and the cap.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('Fix the file it names, then run main.ts again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Keep the library's own caps visible to a reader: the dossier may hold at most
// DOSSIER_MAX_IMAGES images and DOSSIER_MAX_BYTES bytes, and this bounty allows fewer.
void DOSSIER_MAX_IMAGES;
void DOSSIER_MAX_BYTES;

/** One line of hand-in evidence: dossier size and how many screenshots it holds. */
function reportDossier(dossier) {
  const parsed = JSON.parse(new TextDecoder().decode(dossier));
  const shots = parsed.images ?? [];
  console.log(
    `dossier.json written: ${dossier.length} bytes, ` +
      `${shots.length} screenshot${shots.length === 1 ? '' : 's'}`,
  );
}
