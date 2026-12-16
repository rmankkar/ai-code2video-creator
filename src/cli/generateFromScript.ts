#!/usr/bin/env tsx
/**
 * CLI: Generate Audio + Metadata from an existing script (skips script generation)
 *
 * Usage: npm run generate:from-script "<topic>" [options]
 *        npm run generate:from-script "out/<slug>" [options]   # exact topic dir path
 *
 * Reads `script.json` from the topic folder (already placed there by an import or
 * a previous generate:all run), then produces audio, captions, and YouTube metadata
 * from it. The script generation (NVIDIA NIM) step is intentionally skipped.
 *
 * Output: everything lands in the topic folder under out/<slug>/ and is mirrored
 * into src/generated/ and public/audio/<slug>/ via refreshRenderInputs so Remotion
 * can render the video with `npm run generate:video "<topic>"`.
 */

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import {
  generateAudioForScript,
  generateCaptions,
  checkDependencies,
  getAvailableVoices,
} from '../services/ttsGenerator.js';
import { generateMetadataFromScript, saveMetadata } from '../services/metadataGenerator.js';
import { validateScript } from '../types/script.js';
import {
  OUT_ROOT,
  refreshRenderInputs,
  slugifyTopic,
  topicDirsForDir,
} from '../lib/output.js';

function printHelp() {
  const platform = process.platform;
  const platformNames: Record<string, string> = {
    darwin: 'macOS (say)',
    win32: 'Windows (SAPI)',
    linux: 'Linux (espeak)',
  };
  const ttsEngine = platformNames[platform] || platform;

  console.log(`
Usage: npm run generate:from-script "<topic>" [options]

Arguments:
  topic               The topic whose out/<slug>/ folder holds script.json (required)
                      You can also pass an exact path to a topic dir that contains
                      script.json.

Options:
  --voice, -v         Voice name (default: platform-specific)
  --rate, -r          Speech rate in words/min (default: 165)
  --audience, -a      Target audience: general|gamers|tech|casual (default: gamers)
  --duration, -d      Video duration in seconds for metadata (default: 60)
  --theme, -t         Video theme: pixelpulse|neon-noir (default: pixelpulse)
  --list-voices       List available voices for current platform
  --help, -h          Show this help

Examples:
  npm run generate:from-script "AI in Gaming"
  npm run generate:from-script "AI in Gaming" --voice "Alex" --rate 180 --audience tech
  npm run generate:from-script "Neon video" --theme neon-noir
  npm run generate:from-script out/ai-in-gaming-1
  npm run generate:from-script --list-voices

Prerequisites:
  - ffmpeg (install from https://ffmpeg.org/download.html)
  - ${ttsEngine} (built-in on all supported platforms)
`);
  process.exit(0);
}

function findLatestTopicDirWithScript(topic: string): string | null {
  if (!existsSync(OUT_ROOT)) {
    return null;
  }
  const prefix = slugifyTopic(topic);
  let best: string | null = null;
  let bestTime = -1;
  for (const name of readdirSync(OUT_ROOT)) {
    if (name !== prefix && !name.startsWith(`${prefix}-`)) {
      continue;
    }
    const dir = resolve(OUT_ROOT, name);
    let isDir = false;
    try {
      isDir = statSync(dir).isDirectory();
    } catch {
      continue;
    }
    if (!isDir || !existsSync(resolve(dir, 'script.json'))) {
      continue;
    }
    const mtime = statSync(dir).mtimeMs;
    if (mtime > bestTime) {
      bestTime = mtime;
      best = dir;
    }
  }
  return best;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
  }

  if (args.includes('--list-voices')) {
    console.log(`\n🎤 Available voices for ${process.platform}:`);
    const voices = getAvailableVoices();
    if (voices.length === 0) {
      console.log('   (none found - check TTS installation)');
    } else {
      voices.forEach((v) => console.log(`   - ${v}`));
    }
    console.log('');
    process.exit(0);
  }

  const input = args.find((a) => !a.startsWith('--') && !a.startsWith('-'));
  if (!input) {
    console.error('\n❌ Topic (or topic dir path) is required');
    printHelp();
    process.exit(1);
  }

  // Parse options
  const voice = args.includes('--voice') || args.includes('-v')
    ? args[args.indexOf('--voice') !== -1 ? args.indexOf('--voice') + 1 : args.indexOf('-v') + 1]
    : undefined;
  const rate = args.includes('--rate') || args.includes('-r')
    ? parseInt(args[args.indexOf('--rate') !== -1 ? args.indexOf('--rate') + 1 : args.indexOf('-r') + 1], 10)
    : undefined;
  const audience = args.includes('--audience') || args.includes('-a')
    ? args[args.indexOf('--audience') !== -1 ? args.indexOf('--audience') + 1 : args.indexOf('-a') + 1]
    : 'gamers';
  const duration = args.includes('--duration') || args.includes('-d')
    ? parseInt(args[args.indexOf('--duration') !== -1 ? args.indexOf('--duration') + 1 : args.indexOf('-d') + 1], 10)
    : 60;

  const theme = args.includes('--theme') || args.includes('-t')
    ? args[args.indexOf('--theme') !== -1 ? args.indexOf('--theme') + 1 : args.indexOf('-t') + 1]
    : undefined;

  // Check dependencies first
  const deps = checkDependencies();
  if (!deps.ffmpeg || !deps.ffprobe) {
    console.error('\n❌ Missing required dependencies:');
    if (!deps.ffmpeg) console.error('   - ffmpeg not found. Install from: https://ffmpeg.org/download.html');
    if (!deps.ffprobe) console.error('   - ffprobe not found (comes with ffmpeg)');
    console.error(`\n   Platform: ${deps.platform}`);
    process.exit(1);
  }
  if (!deps.tts) {
    console.error('\n❌ Text-to-speech engine not available:');
    if (process.platform === 'darwin') {
      console.error('   - "say" command not found (should be built-in on macOS)');
    } else if (process.platform === 'linux') {
      console.error('   - espeak not found. Install: sudo apt install espeak');
    } else {
      console.error(`   - No TTS engine found for ${process.platform}`);
    }
    process.exit(1);
  }

  // Resolve the topic directory that holds script.json
  let dir: string;
  const direct = resolve(input);
  if (existsSync(direct) && existsSync(resolve(direct, 'script.json'))) {
    dir = direct;
  } else {
    const best = findLatestTopicDirWithScript(input);
    if (!best) {
      console.error(
        `\n❌ No script.json found for "${input}" (looked for out/${slugifyTopic(input)}-*/script.json).`,
      );
      console.error(`   Import the script via the UI first, or place script.json in the topic folder.`);
      process.exit(1);
    }
    dir = best;
  }

  const dirs = topicDirsForDir(dir);
  const slug = dirs.slug;

  console.log(`\n📖 Using script from: ${dir}`);
  console.log(`   Topic: ${dirs.topic} | Slug: ${slug}`);

  const scriptContent = readFileSync(dirs.paths.scriptJson, 'utf-8');
  const script = validateScript(JSON.parse(scriptContent));

  console.log(`   Title: ${script.title}`);
  console.log(`   Scenes: ${script.scenes.length}`);

  // ============================================
  // STEP 1: Generate Audio (script generation skipped)
  // ============================================
  console.log('\n' + '='.repeat(60));
  console.log('🎙️  STEP 1: Generating Audio');
  console.log('='.repeat(60));

  const audioUrlPrefix = `/audio/${slug}`;
  const ttsOptions = {
    outputDir: dirs.audioDir,
    scriptTitle: script.title,
    voice,
    rate,
    audioUrlPrefix,
    manifestPath: dirs.paths.audioManifestJson,
    manifestTsPath: dirs.paths.audioManifestTs,
    captionsPath: dirs.paths.captionsVtt,
  };

  const manifest = await generateAudioForScript(script.scenes, ttsOptions);

  // Generate captions into the topic folder
  generateCaptions(manifest, dirs.paths.captionsVtt);

  // Update composition config with audio manifest
  const configPath = dirs.paths.configJson;
  let fullConfig: Record<string, unknown> = {};
  try {
    const existing = readFileSync(configPath, 'utf-8');
    fullConfig = JSON.parse(existing);
  } catch {
    // Config doesn't exist yet
  }
  fullConfig.audioManifest = manifest;
  if (theme) fullConfig.theme = theme;
  writeFileSync(configPath, JSON.stringify(fullConfig, null, 2));
  console.log(`📝 Composition config updated: ${configPath}`);

  console.log(`\n✅ Audio generation complete!`);
  console.log(`   Segments: ${manifest.segments.length}`);
  console.log(`   Total: ${(manifest.totalDurationMs / 1000).toFixed(1)}s`);

  // Mirror render inputs into src/generated/ and public/audio/<slug>/
  refreshRenderInputs(dirs);

  // ============================================
  // STEP 2: Generate Metadata
  // ============================================
  console.log('\n' + '='.repeat(60));
  console.log('📺 STEP 2: Generating YouTube Metadata');
  console.log('='.repeat(60));

  console.log(`\n🤖 Generating YouTube metadata for: ${script.title}`);
  console.log(`   Audience: ${audience} | Duration: ${duration}s`);

  const metadataResult = await generateMetadataFromScript(dirs.paths.scriptJson, {
    topic: dirs.topic,
    audience: audience as 'general' | 'gamers' | 'tech' | 'casual',
    durationSeconds: duration,
  });

  const { metadata } = metadataResult;

  console.log(`\n📝 TITLE (${metadata.title.length}/100 chars):`);
  console.log(`   ${metadata.title}`);
  console.log(`\n🏷️  TAGS:`);
  console.log(`   ${metadata.tags}`);

  const { jsonPath, txtPath } = saveMetadata(metadata, dirs.dir);
  console.log(`\n✅ Metadata saved:`);
  console.log(`   📄 JSON: ${jsonPath}`);
  console.log(`   📝 Text: ${txtPath}`);

  // Mirror metadata into src/generated/
  refreshRenderInputs(dirs);

  // ============================================
  // SUMMARY
  // ============================================
  console.log('\n' + '='.repeat(60));
  console.log('🎉 AUDIO + METADATA COMPLETE (script generation skipped)');
  console.log('='.repeat(60));
  console.log(`
📁 Topic folder: ${dirs.dir}
   Script:        ${dirs.paths.scriptJson}
   Config:        ${dirs.paths.configJson}
   Audio:         ${manifest.segments.map((s) => s.audioPath).join(', ')}
   Full Audio:    ${manifest.fullAudioPath}
   Captions:      ${dirs.paths.captionsVtt}
   Metadata JSON: ${jsonPath}
   Metadata Text: ${txtPath}

🚀 Render the video: npm run generate:video "${dirs.topic}"
   Output: ${dirs.paths.videoMp4}
`);
}

main();
