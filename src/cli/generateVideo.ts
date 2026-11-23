#!/usr/bin/env tsx
/**
 * CLI: Render the current topic's video into its out folder
 * Usage: npm run generate:video "topic"
 *
 * Syncs the topic folder's generated files into `src/generated/` (the
 * bundle-time inputs Remotion reads), mirrors audio into `public/audio/`,
 * then runs `npx remotion render PixelPulseShort out/<slug>/<slug>.mp4`.
 */

import { spawnSync } from 'child_process';
import { existsSync, readdirSync, statSync } from 'fs';
import { resolve } from 'path';
import {
  OUT_ROOT,
  refreshRenderInputs,
  topicDirsForDir,
} from '../lib/output.js';

function printHelp() {
  console.log(`
Usage: npm run generate:video "topic" [options]

Arguments:
  topic                   The topic whose generated files to render (required)

Options:
  --help, -h              Show this help

Examples:
  npm run generate:video "AI test automation"
  npm run generate:video "Quality engineering"

Description:
  Finds the most recent out/<short-topic>-N/ folder for the topic, syncs its
  script/audio/metadata into src/generated/ and public/audio/, then renders
  the final MP4 into that same topic folder as out/<short-topic>/<short-topic>.mp4.

  Run npm run generate:all "<topic>" first to generate the script, audio
  and metadata for the topic.

Prerequisites:
  - ffmpeg (install from https://ffmpeg.org/download.html)
`);
  process.exit(0);
}

function slugifyTopic(topic: string): string {
  return topic
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 25)
    .replace(/-+$/, '') || 'untitled';
}

function topicNameMatches(topic: string, dirName: string): boolean {
  const slug = slugifyTopic(topic);
  return dirName === slug || dirName.startsWith(`${slug}-`);
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
  }

  const topic = args.find(a => !a.startsWith('--') && !a.startsWith('-'));
  if (!topic) {
    console.error('\n❌ Topic is required');
    printHelp();
  }

  if (!existsSync(OUT_ROOT)) {
    console.error(`\n❌ No out/ folder found. Run npm run generate:all "${topic}" first.`);
    process.exit(1);
  }

  let bestDir: string | null = null;
  let bestTime = -1;
  const prefix = slugifyTopic(topic);
  for (const name of readdirSync(OUT_ROOT)) {
    if (!topicNameMatches(topic, name)) {
      continue;
    }
    const dir = resolve(OUT_ROOT, name);
    let isDir = false;
    try {
      isDir = statSync(dir).isDirectory();
    } catch {
      continue;
    }
    if (!isDir) {
      continue;
    }
    const mtime = statSync(dir).mtimeMs;
    if (mtime > bestTime) {
      bestTime = mtime;
      bestDir = dir;
    }
  }

  if (!bestDir) {
    console.error(
      `\n❌ No generated topic folder found for "${topic}" (looked for out/${prefix}-*).`,
    );
    console.error(`   Run: npm run generate:all "${topic}"`);
    process.exit(1);
  }

  const dirs = topicDirsForDir(bestDir);

  // Sync this topic's files into the bundle-time locations Remotion reads
  refreshRenderInputs(dirs);

  const output = dirs.paths.videoMp4;
  console.log(`\n🎬 Rendering topic "${topic}" from ${bestDir}`);
  console.log(`   Output: ${output}`);

  const localBin = resolve('node_modules/.bin/remotion');
  const command = existsSync(localBin) ? localBin : 'npx';
  const remotionArgs = existsSync(localBin)
    ? ['render', 'PixelPulseShort', output, '--enforce-audio-track']
    : ['remotion', 'render', 'PixelPulseShort', output, '--enforce-audio-track'];

  const result = spawnSync(command, remotionArgs, {
    stdio: 'inherit',
    encoding: 'utf-8',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  console.log(`\n✅ Video rendered: ${output}`);
}

main();
