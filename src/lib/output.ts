/**
 * Per-topic output layout.
 *
 * Every generation run is stored under `out/<short-slug>/` so that each
 * topic keeps its script, audio, captions, metadata and rendered video in
 * its own folder. Running the commands again for a new topic creates a new
 * folder and never overwrites an existing topic.
 *
 * A "latest" mirror is also kept in `src/generated/` (script, config,
 * manifest, captions, metadata) so Remotion can bundle and render the
 * current topic, and audio files are mirrored into `public/audio/<slug>/`
 * because Remotion only serves static files from `public/`.
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
} from 'fs';
import { basename, dirname, resolve, sep } from 'path';

export const OUT_ROOT = resolve('out');
export const GENERATED_DIR = resolve('src/generated');
export const PUBLIC_AUDIO_DIR = resolve('public/audio');

export interface TopicDirs {
  readonly topic: string;
  /** Filesystem-safe short name derived from the topic */
  readonly slug: string;
  readonly dir: string;
  readonly audioDir: string;
  readonly publicAudioDir: string;
  readonly paths: {
    readonly scriptJson: string;
    readonly scriptTs: string;
    readonly configJson: string;
    readonly audioManifestJson: string;
    readonly audioManifestTs: string;
    readonly captionsVtt: string;
    readonly metadataJson: string;
    readonly metadataTxt: string;
    readonly videoMp4: string;
  };
}

export function slugifyTopic(topic: string): string {
  return topic
    .toLowerCase()
    .trim()
    // Collapse any run of non-alphanumeric characters into a single dash
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 25)
    .replace(/-+$/, '') || 'untitled';
}

function topicPaths(slug: string, dir: string): TopicDirs['paths'] {
  return {
    scriptJson: resolve(dir, 'script.json'),
    scriptTs: resolve(dir, 'script.ts'),
    configJson: resolve(dir, 'composition-config.json'),
    audioManifestJson: resolve(dir, 'audio-manifest.json'),
    audioManifestTs: resolve(dir, 'audio-manifest.ts'),
    captionsVtt: resolve(dir, 'captions.vtt'),
    metadataJson: resolve(dir, 'youtube-metadata.json'),
    metadataTxt: resolve(dir, 'youtube-metadata.txt'),
    videoMp4: resolve(dir, `${slug}.mp4`),
  };
}

/**
 * Create (or reuse) the output folder for a topic.
 *
 * The first run for a topic gets `out/<slug>/`. If that folder already
 * exists (re-running the same topic), the next free `out/<slug>-N/` is
 * used so earlier topics are never overwritten.
 */
export function createTopicDir(topic: string): TopicDirs {
  const base = slugifyTopic(topic);
  let dir = resolve(OUT_ROOT, base);
  let counter = 0;
  while (existsSync(dir)) {
    dir = resolve(OUT_ROOT, `${base}-${++counter}`);
  }
  const slug = basename(dir);
  mkdirSync(dir, { recursive: true });
  mkdirSync(resolve(dir, 'audio'), { recursive: true });
  return {
    topic,
    slug,
    dir,
    audioDir: resolve(dir, 'audio'),
    publicAudioDir: resolve(PUBLIC_AUDIO_DIR, slug),
    paths: topicPaths(slug, dir),
  };
}

/**
 * Resolve the topic folder for a script path when that script lives inside
 * an `out/<slug>/` folder. Returns null otherwise (e.g. `src/generated/`).
 */
export function topicDirFromScriptPath(scriptPath: string): string | null {
  const abs = resolve(scriptPath);
  const outPrefix = OUT_ROOT.endsWith(sep) ? OUT_ROOT : `${OUT_ROOT}${sep}`;
  if (!abs.startsWith(outPrefix)) {
    return null;
  }
  const first = relative(OUT_ROOT, abs).split(sep).filter(Boolean)[0];
  if (!first || first.includes('.')) {
    return null;
  }
  return resolve(OUT_ROOT, first);
}

function relative(from: string, to: string): string {
  // `path.relative` is not imported above on purpose; keep this tiny
  const fromParts = from.split(sep).filter(Boolean);
  const toParts = to.split(sep).filter(Boolean);
  let i = 0;
  while (i < fromParts.length && i < toParts.length && fromParts[i] === toParts[i]) {
    i++;
  }
  const up = Array.from({ length: fromParts.length - i }, () => '..');
  return [...up, ...toParts.slice(i)].join(sep);
}

/** Most recent topic folder under `out/` that contains a generated script. */
export function findLatestTopicDir(): string | null {
  if (!existsSync(OUT_ROOT)) {
    return null;
  }
  let best: string | null = null;
  let bestTime = -1;
  for (const name of readdirSync(OUT_ROOT)) {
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

/** Build `TopicDirs` for an existing folder (e.g. picked up by `findLatestTopicDir`). */
export function topicDirsForDir(dir: string): TopicDirs {
  const slug = basename(dir);
  return {
    topic: slug,
    slug,
    dir,
    audioDir: resolve(dir, 'audio'),
    publicAudioDir: resolve(PUBLIC_AUDIO_DIR, slug),
    paths: topicPaths(slug, dir),
  };
}

function copyFileSyncIfExists(from: string, to: string): boolean {
  if (!existsSync(from)) {
    return false;
  }
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  return true;
}

/**
 * Mirror the topic folder's render inputs into `src/generated/` (bundle-time
 * inputs for Remotion) and its audio MP3s into `public/audio/<slug>/`
 * (static files served to the Remotion player).
 */
export function refreshRenderInputs(dirs: TopicDirs): void {
  mkdirSync(GENERATED_DIR, { recursive: true });

  copyFileSyncIfExists(dirs.paths.scriptJson, resolve(GENERATED_DIR, 'script.json'));
  copyFileSyncIfExists(dirs.paths.scriptTs, resolve(GENERATED_DIR, 'script.ts'));
  copyFileSyncIfExists(dirs.paths.configJson, resolve(GENERATED_DIR, 'composition-config.json'));
  copyFileSyncIfExists(
    dirs.paths.audioManifestJson,
    resolve(GENERATED_DIR, 'audio-manifest.json'),
  );
  copyFileSyncIfExists(
    dirs.paths.audioManifestTs,
    resolve(GENERATED_DIR, 'audio-manifest.ts'),
  );
  copyFileSyncIfExists(dirs.paths.captionsVtt, resolve(GENERATED_DIR, 'captions.vtt'));
  copyFileSyncIfExists(
    dirs.paths.metadataJson,
    resolve(GENERATED_DIR, 'youtube-metadata.json'),
  );
  copyFileSyncIfExists(
    dirs.paths.metadataTxt,
    resolve(GENERATED_DIR, 'youtube-metadata.txt'),
  );

  // Refresh the public audio mirror for this topic
  const publicAudioDir = dirs.publicAudioDir;
  rmSync(publicAudioDir, { recursive: true, force: true });
  mkdirSync(publicAudioDir, { recursive: true });
  if (existsSync(dirs.audioDir)) {
    for (const file of readdirSync(dirs.audioDir)) {
      if (file.endsWith('.mp3')) {
        copyFileSync(resolve(dirs.audioDir, file), resolve(publicAudioDir, file));
      }
    }
  }
}
