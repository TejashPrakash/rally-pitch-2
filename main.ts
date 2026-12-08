// Entry handler for Rally Pitch: copies game/ and screenshots/ to the output directory
// and writes dossier.json using the vendored make.fun library. Node 22, stdlib only.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

function main(): void {
  // Resolve directories
  const repoRoot = fileURLToPath(new URL('.', import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  const gameDst = join(outDir, 'game');
  const shotsDst = join(outDir, 'screenshots');

  // Ensure output directory exists
  mkdirSync(outDir, { recursive: true });

  // Verify required source directories exist
  if (!existsSync(gameSrc)) {
    console.error('main.ts: game/ directory not found beside this file');
    process.exitCode = 1;
    return;
  }
  if (!existsSync(shotsSrc)) {
    console.error('main.ts: screenshots/ directory not found beside this file');
    process.exitCode = 1;
    return;
  }

  // Copy game/ to output
  cpSync(gameSrc, gameDst, { recursive: true });

  // Copy screenshots/ to output
  cpSync(shotsSrc, shotsDst, { recursive: true });

  // Dossier caps matching the scorer's gate.json
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };

  // Build and write dossier.json
  try {
    const dossierBytes = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Entry written to ${outDir}`);
}

main();