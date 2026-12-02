// Sprout Hollow's hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as the
// grader expects. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Modes:
//   node main.ts --check    build the dossier into a throwaway directory and
//                           report every problem, without touching /output
//   node main.ts --summary  print the entry's file counts and sizes
//   node main.ts            the hand-in itself

import { cpSync, existsSync, mkdtempSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const mode = args.includes('--check') ? 'check' : args.includes('--summary') ? 'summary' : 'handin';
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the entry's own files into `dir`, ready for buildDossier. */
function stageEntry(dir: string): void {
  mkdirSync(dir, { recursive: true });
  cpSync(join(here, 'game'), join(dir, 'game'), { recursive: true });
  mkdirSync(join(dir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(dir, 'screenshots'), { recursive: true });
  }
}

/** Every file under `dir`, as paths relative to it, with sizes. */
function walkFiles(dir: string, prefix = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walkFiles(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push({ path: rel, bytes: statSync(join(dir, entry.name)).size });
  }
  return found;
}

/** Try to write the dossier for `dir`; return the refusal lines, if any. */
function dossierProblems(dir: string): string[] {
  try {
    buildDossier(dir, caps);
    return [];
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    return [err.message];
  }
}

/** Human-readable one-line summary of the entry as staged in `dir`. */
function summaryLines(dir: string): string[] {
  const gameFiles = walkFiles(join(dir, 'game'));
  const shots = existsSync(join(dir, 'screenshots'))
    ? readdirSync(join(dir, 'screenshots')).filter((name) => !name.startsWith('.')).sort()
    : [];
  const shotBytes = shots.reduce((sum, name) => sum + statSync(join(dir, 'screenshots', name)).size, 0);
  return [
    `game/: ${gameFiles.length} files, ${gameFiles.reduce((sum, f) => sum + f.bytes, 0).toLocaleString('en-US')} bytes`,
    `screenshots/: ${shots.length} images (${shots.join(', ')}), ${shotBytes.toLocaleString('en-US')} bytes`,
    `screenshots cap: at most ${caps.screenshots?.max ?? DOSSIER_MAX_IMAGES} images, ${(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES).toLocaleString('en-US')} bytes each`,
  ];
}

if (mode === 'summary') {
  const staged = mkdtempSync(join(tmpdir(), 'sprout-hollow-summary-'));
  try {
    stageEntry(staged);
    console.log(['Sprout Hollow — entry summary', ...summaryLines(staged)].join('\n'));
  } finally {
    rmSync(staged, { recursive: true, force: true });
  }
} else if (mode === 'check') {
  const staged = mkdtempSync(join(tmpdir(), 'sprout-hollow-check-'));
  try {
    stageEntry(staged);
    const problems = dossierProblems(staged);
    if (problems.length === 0) {
      console.log('check: OK — dossier builds cleanly');
      console.log(summaryLines(staged).map((line) => `  ${line}`).join('\n'));
    } else {
      console.error('check: FAILED — the dossier refuses this entry:');
      for (const problem of problems) console.error(`  ${problem}`);
      process.exitCode = 1;
    }
  } finally {
    rmSync(staged, { recursive: true, force: true });
  }
} else {
  stageEntry(out);
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`handed in: dossier.json written to ${out}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
