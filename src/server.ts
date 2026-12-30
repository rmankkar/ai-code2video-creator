#!/usr/bin/env tsx
/**
 * Simple UI server for the AI video generator.
 *
 * Runs on port 3003 (Remotion Studio uses 3000).
 * Endpoints:
 *   GET    /                      -> serves the UI (ui/index.html)
 *   GET    /api/topics            -> list topic folders under out/
 *   POST   /api/generate/all      -> run `npm run generate:all "<topic>"`
 *   POST   /api/generate/video    -> run `npm run generate:video "<topic>"`
 *   POST   /api/generate/thumbnail -> run thumbnail generation (Gemini + Pollinations.ai)
 *   GET    /api/thumbnail/:slug   -> serve saved thumbnail PNG
 *   GET    /api/video/:slug       -> stream the rendered MP4
 *   GET    /api/events            -> SSE stream of live logs
 *
 * Usage:
 *   npm run server      # start UI server on http://localhost:3001
 *   npm run dev         # (separate terminal) Remotion Studio on http://localhost:3000
 */

import { config } from 'dotenv';
config();

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import {
  generateYouTubeAuthUrl,
  exchangeCodeForTokens,
  disconnectYouTube,
  getYouTubeConnectionStatus,
  isYouTubeConnected,
  uploadVideo,
  getUploadHistory,
  getUploadProgress,
  setThumbnail,
} from './services/youtube.js';
import { spawn, ChildProcess } from 'child_process';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { basename, resolve } from 'path';

import { VIDEO_CONFIG } from './config/video.js';
import { validateScript, type VideoScript } from './types/script.js';
import { createTopicDir, refreshRenderInputs } from './lib/output.js';

const app = express();
const PORT = 3003;

const OUT_ROOT = resolve('out');
const PUBLIC_UI = resolve('ui');

app.use(cors());
app.use(express.json());

// Multer config for thumbnail uploads (max 2 MB, stored in gitignored src/generated/thumbnails)
mkdirSync(resolve('src/generated/thumbnails'), { recursive: true });
const thumbnailUpload = multer({
  dest: resolve('src/generated/thumbnails'),
  limits: { fileSize: 15 * 1024 * 1024 },
});

// ---------------------------------------------------------------------------
// SSE log streaming
// ---------------------------------------------------------------------------

type LogClient = { id: string; res: express.Response };
const logClients = new Map<string, LogClient>();

function broadcast(line: string) {
  const data = `data: ${JSON.stringify({ message: line })}\n\n`;
  const dead: string[] = [];
  for (const [id, client] of logClients) {
    try {
      client.res.write(data);
    } catch {
      dead.push(id);
    }
  }
  for (const id of dead) logClients.delete(id);
}

app.get('/api/events', (_req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.write('\n');
  const id = crypto.randomUUID();
  logClients.set(id, { id, res });
  res.on('close', () => logClients.delete(id));
});

// ---------------------------------------------------------------------------
// Process state (one generation at a time)
// ---------------------------------------------------------------------------

let currentProcess: ChildProcess | null = null;
let currentTopic = '';
let currentKind = '';

function isRunning(): boolean {
  return currentProcess !== null;
}

function spawnLog(kind: string, topic: string, args: string[]) {
  broadcast(`🚀 ${kind} "${topic}"`);
  const child = spawn('npx', ['tsx', ...args], {
    stdio: ['pipe', 'pipe', 'pipe'],
    cwd: process.cwd(),
  });
  currentProcess = child;
  currentTopic = topic;
  currentKind = kind;

  child.stdout.on('data', (chunk) => broadcast(chunk.toString()));
  child.stderr.on('data', (chunk) => broadcast(chunk.toString()));

  child.on('close', (code) => {
    broadcast(
      `✅ ${kind} "${topic}" exited with code ${code ?? 'unknown'}`,
    );
    currentProcess = null;
    currentTopic = '';
    currentKind = '';
  });

  child.on('error', (err) => {
    broadcast(`❌ ${kind} "${topic}" error: ${err.message}`);
    currentProcess = null;
    currentTopic = '';
    currentKind = '';
  });
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

app.get('/api/topics', (_req, res) => {
  if (!existsSync(OUT_ROOT)) {
    return res.json([]);
  }
  const topics = readdirSync(OUT_ROOT)
    .map((name) => {
      const dir = resolve(OUT_ROOT, name);
      let stats;
      try {
        stats = statSync(dir);
      } catch {
        return null;
      }
      if (!stats.isDirectory()) return null;
      const mp4 = resolve(dir, `${name}.mp4`);
      const hasMp4 = existsSync(mp4);
      // Prefer creation time (birthtime), fall back to modification time
      const createdAt = stats.birthtimeMs > 0 ? stats.birthtimeMs : stats.mtimeMs;
      return {
        name,
        slug: name,
        hasMp4,
        mp4Url: hasMp4 ? `/api/video/${name}` : null,
        createdAt,
      };
    })
    .filter((t): t is NonNullable<typeof t> => t !== null)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  res.json(topics);
});

app.get('/api/trending-topics', async (_req, res) => {
  try {
    const response = await fetch(
      'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=15',
      { signal: AbortSignal.timeout(10000) },
    );
    if (!response.ok) {
      throw new Error(`HN API HTTP ${response.status}`);
    }
    const data = await response.json();
    const topics = (data.hits || []).map((hit: any, i: number) => ({
      id: `hn-${hit.objectID || i}`,
      title: hit.title || '',
      source: 'hn',
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
    }));
    res.json({ topics });
  } catch {
    const fallback = [
      'AI agents in 2026',
      'LLM coding tools',
      'macOS automation',
      'Remotion video generation',
      'NVIDIA NIM LLMs',
      'ffmpeg workflows',
      'YouTube Shorts strategy',
      'vertical video trends',
      'AI video editing',
      'developer productivity tools',
    ];
    res.json({
      topics: fallback.map((t, i) => ({ id: `curated-${i}`, title: t, source: 'curated' })),
    });
  }
});

// ---------------------------------------------------------------------------
// HN source context for a trending topic (post body + top comments)
// ---------------------------------------------------------------------------

app.get('/api/trending-topics/:objectID/context', async (_req, res) => {
  try {
    const { objectID } = _req.params;
    const itemRes = await fetch(
      `https://hn.algolia.com/api/v1/items/${objectID}`,
      { signal: AbortSignal.timeout(10000) },
    );
    if (!itemRes.ok) {
      throw new Error(`HN item API HTTP ${itemRes.status}`);
    }
    const item = await itemRes.json();

    const storyText = item.story_text || '';

    let topComments: string[] = [];
    const commentRes = await fetch(
      `https://hn.algolia.com/api/v1/search?tags=comment&parent_story=${objectID}&hitsPerPage=5`,
      { signal: AbortSignal.timeout(10000) },
    );
    if (commentRes.ok) {
      const commentData = await commentRes.json();
      topComments = (commentData.hits || [])
        .slice(0, 3)
        .map((c: any) => c.comment_text || c.story_text || '')
        .filter(Boolean);
    }

    res.json({ storyText, topComments });
  } catch {
    res.json({ storyText: '', topComments: [] });
  }
});

// ---------------------------------------------------------------------------
// YouTube OAuth2 authentication
// ---------------------------------------------------------------------------

app.get('/api/youtube/status', async (_req, res) => {
  try {
    const status = await getYouTubeConnectionStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ connected: false, error: 'Failed to check YouTube status' });
  }
});

app.get('/api/youtube/auth', (_req, res) => {
  const clientId = process.env.GOOGLE_YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_YOUTUBE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_YOUTUBE_REDIRECT_URI || 'http://localhost:3003/api/youtube/callback';

  if (!clientId || !clientSecret) {
    return res.status(500).json({ error: 'YouTube OAuth credentials not configured. Set GOOGLE_YOUTUBE_CLIENT_ID and GOOGLE_YOUTUBE_CLIENT_SECRET in .env' });
  }

  const authUrl = generateYouTubeAuthUrl({ clientId, clientSecret, redirectUri });
  res.json({ authUrl });
});

app.get('/api/youtube/callback', async (req, res) => {
  const { code, error } = req.query as { code?: string; error?: string };

  if (error) {
    return res.status(400).json({ error: `YouTube OAuth error: ${error}` });
  }

  if (!code) {
    return res.status(400).json({ error: 'No authorization code provided' });
  }

  const clientId = process.env.GOOGLE_YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_YOUTUBE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_YOUTUBE_REDIRECT_URI || 'http://localhost:3003/api/youtube/callback';

  if (!clientId || !clientSecret) {
    return res.status(500).json({ error: 'YouTube OAuth credentials not configured' });
  }

  try {
    await exchangeCodeForTokens(code, { clientId, clientSecret, redirectUri });
    // Redirect back to UI with success indicator
    res.redirect('http://localhost:3003/?youtube=connected');
  } catch (error) {
    res.status(500).json({ error: 'Failed to exchange authorization code for tokens' });
  }
});

app.post('/api/youtube/disconnect', (_req, res) => {
  try {
    disconnectYouTube();
    res.json({ ok: true, connected: false });
  } catch (error) {
    res.status(500).json({ error: 'Failed to disconnect YouTube' });
  }
});

// ---------------------------------------------------------------------------
// YouTube video listing and upload
// ---------------------------------------------------------------------------

app.get('/api/youtube/videos', (_req, res) => {
  try {
    if (!existsSync(OUT_ROOT)) {
      return res.json([]);
    }
    const history = getUploadHistory();
    const videos = readdirSync(OUT_ROOT)
      .map((name) => {
        const dir = resolve(OUT_ROOT, name);
        let isDir = false;
        try {
          isDir = statSync(dir).isDirectory();
        } catch {
          return null;
        }
        if (!isDir) return null;
        const mp4 = resolve(dir, `${name}.mp4`);
        if (!existsSync(mp4)) return null;
        const stats = statSync(mp4);
        // Prefer creation time (birthtime), fall back to modification time
        const createdAt = stats.birthtimeMs > 0 ? stats.birthtimeMs : stats.mtimeMs;
        // Match to the most recent upload history entry for this video so we
        // know its YouTube videoId (needed to set a thumbnail).
        const historyEntry = history
          .filter((h) => h.videoId)
          .sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() -
              new Date(a.createdAt || 0).getTime(),
          )
          .find((h) => h.title === name);
        return {
          name,
          slug: name,
          filePath: mp4,
          fileSize: stats.size,
          createdAt,
          mp4Url: `/api/video/${name}`,
          videoId: historyEntry?.videoId || '',
        };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null)
      // Newest videos first (descending order of creation)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list videos' });
  }
});

app.get('/api/youtube/metadata/:slug', (_req, res) => {
  try {
    const { slug } = _req.params;
    const file = resolve(OUT_ROOT, slug, 'youtube-metadata.json');
    if (!existsSync(file)) {
      return res.status(404).json({ error: 'YouTube metadata not found for this video' });
    }
    const metadata = JSON.parse(readFileSync(file, 'utf-8'));
    res.json(metadata);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load YouTube metadata' });
  }
});

app.get('/api/script/:slug', (_req, res) => {
  try {
    const { slug } = _req.params;
    const topicDir = findTopicDirForSlug(slug);
    if (!topicDir) {
      return res.status(404).json({ error: 'topic not found' });
    }
    const file = resolve(topicDir, 'script.json');
    if (!existsSync(file)) {
      return res.status(404).json({ error: 'script not found' });
    }
    res.setHeader('Content-Type', 'application/json');
    createReadStream(file).pipe(res);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load script' });
  }
});

app.post('/api/youtube/upload', thumbnailUpload.single('thumbnail'), async (req, res) => {
  let thumbnailPath: string | undefined;
  try {
    if (!isYouTubeConnected()) {
      return res.status(401).json({ error: 'YouTube not connected. Connect your account first.' });
    }

    const {
      videoPath,
      title,
      description,
      tags,
      categoryId,
      privacyStatus = 'private',
      publishAt,
      madeForKids,
    } = req.body as {
      videoPath?: string;
      title?: string;
      description?: string;
      tags?: string;
      categoryId?: string;
      privacyStatus?: 'public' | 'private' | 'unlisted';
      publishAt?: string;
      madeForKids?: string | boolean;
    };

    if (!videoPath || typeof videoPath !== 'string') {
      return res.status(400).json({ error: 'videoPath is required' });
    }
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title is required' });
    }

    // Validate videoPath is within the out/ directory (security: no arbitrary paths)
    const absPath = resolve(videoPath);
    const outPrefix = OUT_ROOT.endsWith('/') ? OUT_ROOT : `${OUT_ROOT}/`;
    if (!absPath.startsWith(outPrefix) && absPath !== OUT_ROOT) {
      return res.status(400).json({ error: 'Video path must be within the out/ directory' });
    }

    const file = req.file as Express.Multer.File | undefined;
    if (file) {
      thumbnailPath = file.path;
    }

    const result = await uploadVideo({
      videoPath: absPath,
      title,
      description: description || '',
      tags: tags || '',
      categoryId,
      privacyStatus,
      publishAt,
      madeForKids: madeForKids === true || madeForKids === 'true',
    });

    // Set custom thumbnail on the uploaded video if one was provided
    let thumbnailError: string | undefined;
    if (thumbnailPath) {
      const msgStart = `[YouTube Thumbnail] Starting thumbnail upload for video ${result.videoId}, file=${thumbnailPath}`;
      console.log(msgStart);
      broadcast(msgStart);
      try {
        await setThumbnail({
          videoId: result.videoId,
          thumbnailPath,
        });
        const msgDone = `[YouTube Thumbnail] Thumbnail upload FINISHED successfully for video ${result.videoId}`;
        console.log(msgDone);
        broadcast(msgDone);
      } catch (err) {
        thumbnailError = err instanceof Error ? err.message : 'Thumbnail set failed';
        const msgFail = `[YouTube Thumbnail] Thumbnail upload FAILED for video ${result.videoId}: ${thumbnailError}`;
        console.log(msgFail);
        broadcast(msgFail);
      } finally {
        unlinkSync(thumbnailPath);
      }
    }

    res.json({ ok: true, ...result, ...(thumbnailError ? { thumbnailWarning: thumbnailError } : {}) });
  } catch (error) {
    if (thumbnailPath) {
      try {
        unlinkSync(thumbnailPath);
      } catch {
        // ignore cleanup errors
      }
    }
    const msg = error instanceof Error ? error.message : 'Upload failed';
    res.status(500).json({ error: msg });
  }
});

// Thumbnail upload (browse a local image file, set as YouTube video thumbnail)
app.post(
  '/api/youtube/upload-thumbnail',
  thumbnailUpload.single('thumbnail'),
  async (req, res) => {
    const file = req.file as Express.Multer.File | undefined;
    const { videoId } = req.body as { videoId?: string };

    if (!isYouTubeConnected()) {
      return res
        .status(401)
        .json({ error: 'YouTube not connected. Connect your account first.' });
    }
    if (!videoId || typeof videoId !== 'string') {
      return res.status(400).json({ error: 'videoId is required' });
    }
    if (!file) {
      return res.status(400).json({ error: 'thumbnail file is required' });
    }

    try {
      const result = await setThumbnail({
        videoId,
        thumbnailPath: file.path,
      });

      // Clean up the temp file now that it has been uploaded to YouTube
      try {
        unlinkSync(file.path);
      } catch {
        // ignore cleanup errors
      }

      res.json({ ok: true, ...result });
    } catch (error) {
      // Clean up the temp file on failure too
      try {
        unlinkSync(file.path);
      } catch {
        // ignore cleanup errors
      }
      const msg = error instanceof Error ? error.message : 'Thumbnail upload failed';
      res.status(500).json({ error: msg });
    }
  },
);

app.get('/api/youtube/upload/:id', (_req, res) => {
  const { id } = _req.params;
  const progress = getUploadProgress(id);
  if (!progress) {
    return res.status(404).json({ error: 'Upload not found or already completed' });
  }
  res.json(progress);
});

app.get('/api/youtube/history', (_req, res) => {
  try {
    const history = getUploadHistory();
    res.json({ history });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load upload history' });
  }
});

app.post('/api/generate/all', (req, res) => {
  const { topic, sourceContext, theme } = req.body as { topic?: string; sourceContext?: string; theme?: string };
  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'topic is required' });
  }
  if (isRunning()) {
    return res
      .status(409)
      .json({ error: `${currentKind} "${currentTopic}" is already running` });
  }
  const cliArgs = ['src/cli/generateAll.ts', topic];
  if (sourceContext && typeof sourceContext === 'string') {
    cliArgs.push('--source-context', sourceContext);
  }
  if (theme && typeof theme === 'string') {
    cliArgs.push('--theme', theme);
  }
  res.json({ ok: true, started: true, topic, theme: theme ?? 'pixelpulse' });
  spawnLog('generate:all', topic, cliArgs);
});

app.post('/api/generate/video', (req, res) => {
  const { topic } = req.body as { topic?: string };
  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'topic is required' });
  }
  if (isRunning()) {
    return res
      .status(409)
      .json({ error: `${currentKind} "${currentTopic}" is already running` });
  }
  res.json({ ok: true, started: true, topic });
  spawnLog('generate:video', topic, ['src/cli/generateVideo.ts', topic]);
});

app.post('/api/generate/from-script', (req, res) => {
  if (isRunning()) {
    return res
      .status(409)
      .json({ error: `${currentKind} "${currentTopic}" is already running` });
  }

  const { script, topic, voice, rate, audience, durationSeconds, theme } = req.body as {
    script?: unknown;
    topic?: string;
    voice?: string;
    rate?: number;
    audience?: string;
    durationSeconds?: number;
    theme?: string;
  };

  if (!script || typeof script !== 'object') {
    return res.status(400).json({ error: 'script is required' });
  }

  let normalized: VideoScript;
  try {
    normalized = validateScript(script) as VideoScript;
  } catch (error) {
    return res.status(400).json({
      error: `Invalid script: ${error instanceof Error ? error.message : String(error)}`,
    });
  }

  // Normalize the imported script so it renders identically to a generated one
  // (script generation is skipped — we only fix frame/layout metadata).
  const now = new Date().toISOString();
  normalized = {
    ...normalized,
    durationFrames: VIDEO_CONFIG.durationInFrames,
    fps: VIDEO_CONFIG.fps,
    width: VIDEO_CONFIG.width,
    height: VIDEO_CONFIG.height,
    theme: theme ?? normalized.theme ?? 'pixelpulse',
    scenes: normalized.scenes.map((scene, i) => ({
      ...scene,
      startFrame: i * VIDEO_CONFIG.sceneDurationFrames,
      endFrame: (i + 1) * VIDEO_CONFIG.sceneDurationFrames,
    })),
    metadata: {
      generatedAt: normalized.metadata?.generatedAt ?? now,
      model: normalized.metadata?.model ?? 'user-imported',
      prompt: normalized.metadata?.prompt ?? 'User-provided script (UI import)',
      version: normalized.metadata?.version ?? '1.0.0',
    },
  };

  const t = topic || normalized.title;
  const dirs = createTopicDir(t);

  // Write script files synchronously so the script is immediately available
  // to Remotion (and to the UI preview) before audio/metadata are generated.
  writeFileSync(dirs.paths.scriptJson, JSON.stringify(normalized, null, 2));

  const tsPath = dirs.paths.scriptTs;
  writeFileSync(
    tsPath,
    `// Auto-generated — do not edit manually
import type { VideoScript } from '../types/script';

const script: VideoScript = ${JSON.stringify(normalized, null, 2)};

export default script;
`,
  );

  const configPath = dirs.paths.configJson;
  writeFileSync(
    configPath,
    JSON.stringify(
      {
        scriptPath: './generated/script',
        script: normalized,
        video: {
          durationInFrames: normalized.durationFrames,
          fps: normalized.fps,
          width: normalized.width,
          height: normalized.height,
        },
      },
      null,
      2,
    ),
  );

  refreshRenderInputs(dirs);

  // Spawn the audio + metadata generation (script generation is skipped).
  // Logs are streamed to the UI via the existing SSE log channel.
  const cliArgs: string[] = ['src/cli/generateFromScript.ts', dirs.dir];
  if (voice) cliArgs.push('--voice', voice);
  if (rate !== undefined) cliArgs.push('--rate', String(rate));
  if (audience) cliArgs.push('--audience', audience);
  if (durationSeconds !== undefined) cliArgs.push('--duration', String(durationSeconds));
  if (theme) cliArgs.push('--theme', theme);
  spawnLog('generate:from-script', t, cliArgs);

  res.json({ ok: true, started: true, topic: t, slug: dirs.slug, dir: dirs.dir });
});

app.post('/api/drive/upload-all', (req, res) => {
  const { topic } = req.body as { topic?: string };
  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'topic is required' });
  }
  if (isRunning()) {
    return res
      .status(409)
      .json({ error: `${currentKind} "${currentTopic}" is already running` });
  }
  res.json({ ok: true, started: true, topic });
  spawnLog('upload:drive', topic, ['src/cli/uploadToDrive.ts', topic, '--all']);
});

app.post('/api/drive/upload-all-topics', (_req, res) => {
  if (isRunning()) {
    return res
      .status(409)
      .json({ error: `${currentKind} "${currentTopic}" is already running` });
  }
  res.json({ ok: true, started: true });
  spawnLog('upload:drive', 'all topics', ['src/cli/uploadToDrive.ts', '--all-topics']);
});

app.post('/api/stop', (_req, res) => {
  if (!currentProcess) {
    return res.status(409).json({ error: 'No generation running' });
  }
  currentProcess.kill();
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Thumbnail generation (Gemini text + Pollinations image, zero billing)
// ---------------------------------------------------------------------------

function slugifyForDir(topic: string): string {
  return topic
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 25)
    .replace(/-+$/, '') || 'untitled';
}

function findTopicDirForSlug(slug: string): string | null {
  const direct = resolve(OUT_ROOT, slug);
  if (existsSync(direct)) return direct;
  try {
    for (const name of readdirSync(OUT_ROOT)) {
      if (name.startsWith(`${slug}-`)) {
        const candidate = resolve(OUT_ROOT, name);
        if (existsSync(resolve(candidate, 'script.json'))) {
          return candidate;
        }
      }
    }
  } catch {
    // fall through
  }
  return null;
}

app.post('/api/generate/thumbnail', async (req, res) => {
  const { topic } = req.body as { topic?: string };
  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'topic is required' });
  }
  if (isRunning()) {
    return res
      .status(409)
      .json({ error: `${currentKind} "${currentTopic}" is already running` });
  }

  const topicDir = findTopicDirForSlug(slugifyForDir(topic));
  if (!topicDir) {
    return res.status(404).json({ error: `No script.json found for topic "${topic}". Run Generate All first.` });
  }

  const actualSlug = basename(topicDir);
  const scriptPath = resolve(topicDir, 'script.json');
  let script: any;
  try {
    script = JSON.parse(readFileSync(scriptPath, 'utf-8'));
  } catch {
    return res.status(500).json({ error: 'Failed to read script.json' });
  }

  try {
    broadcast(`🎨 Generating thumbnail for "${topic}"`);

    // Build visual prompt + hook text from script content (no Gemini needed)
    const scriptTitle = script.title || topic;
    const sceneText = (script.scenes || [])
      .map((s: any) => s.narration || s.description || '')
      .join(' ');
    const visualPrompt = `${scriptTitle} — ${topic}. ${sceneText}. Dramatic vertical 9:16 composition, high contrast, cinematic lighting, YouTube Shorts thumbnail style.`;
    const hookText = scriptTitle;

    // Step 2: Pollinations.ai — generate 1080x1920 image (free, no auth)
    const encodedPrompt = encodeURIComponent(visualPrompt);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1080&height=1920&model=flux&nologo=true`;

    const imageResponse = await fetch(imageUrl, { signal: AbortSignal.timeout(60000) });
    if (!imageResponse.ok) {
      throw new Error(`Image generation failed: HTTP ${imageResponse.status}`);
    }

    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
    const mimeType = imageResponse.headers.get('content-type') || 'image/png';

    // Save thumbnail to topic folder
    const thumbnailPath = resolve(topicDir, 'thumbnail.png');
    writeFileSync(thumbnailPath, imageBuffer);

    const base64 = imageBuffer.toString('base64');

    broadcast(`✅ Thumbnail generated for "${topic}"`);

    res.json({
      base64,
      mimeType,
      hookText,
      visualPrompt,
      thumbnailUrl: `/api/thumbnail/${actualSlug}`,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    broadcast(`❌ Thumbnail failed for "${topic}": ${msg}`);
    res.status(500).json({ error: msg });
  }
});

app.get('/api/thumbnail/:slug', (req, res) => {
  const { slug } = req.params;
  const topicDir = findTopicDirForSlug(slug);
  if (!topicDir) {
    return res.status(404).json({ error: 'topic not found' });
  }
  const file = resolve(topicDir, 'thumbnail.png');
  if (!existsSync(file)) {
    return res.status(404).json({ error: 'thumbnail not found' });
  }
  res.setHeader('Content-Type', 'image/png');
  createReadStream(file).pipe(res);
});

app.get('/api/status', (_req, res) => {
  res.json({
    running: isRunning(),
    topic: currentTopic,
    kind: currentKind,
  });
});

app.get('/api/video/:slug', (req, res) => {
  const { slug } = req.params;
  const file = resolve(OUT_ROOT, slug, `${slug}.mp4`);
  if (!existsSync(file)) {
    return res.status(404).json({ error: 'video not found' });
  }
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  createReadStream(file).pipe(res);
});

app.get('/', (_req, res) => {
  res.sendFile(resolve(PUBLIC_UI, 'index.html'));
});

app.listen(PORT, () => {
  broadcast(`🖥 UI server listening on http://localhost:${PORT}`);
  console.log(`🖥 UI server: http://localhost:${PORT}`);
});
