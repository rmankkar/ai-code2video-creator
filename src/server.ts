#!/usr/bin/env tsx
/**
 * Simple UI server for the AI video generator.
 *
 * Runs on port 3003 (Remotion Studio uses 3000).
 * Endpoints:
 *   GET    /                      -> serves the UI (public/ui/index.html)
 *   GET    /api/topics            -> list topic folders under out/
 *   POST   /api/generate/all      -> run `npm run generate:all "<topic>"`
 *   POST   /api/generate/video    -> run `npm run generate:video "<topic>"`
 *   GET    /api/video/:slug       -> stream the rendered MP4
 *   GET    /api/events            -> SSE stream of live logs
 *
 * Usage:
 *   npm run server      # start UI server on http://localhost:3001
 *   npm run dev         # (separate terminal) Remotion Studio on http://localhost:3000
 */

import express from 'express';
import cors from 'cors';
import { spawn, ChildProcess } from 'child_process';
import {
  createReadStream,
  existsSync,
  readdirSync,
  statSync,
} from 'fs';
import { resolve } from 'path';

const app = express();
const PORT = 3003;

const OUT_ROOT = resolve('out');
const PUBLIC_UI = resolve('public/ui');

app.use(cors());
app.use(express.json());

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
      let isDir = false;
      try {
        isDir = statSync(dir).isDirectory();
      } catch {
        return null;
      }
      if (!isDir) return null;
      const mp4 = resolve(dir, `${name}.mp4`);
      return {
        name,
        slug: name,
        hasMp4: existsSync(mp4),
        mp4Url: existsSync(mp4) ? `/api/video/${name}` : null,
      };
    })
    .filter((t): t is NonNullable<typeof t> => t !== null)
    .sort((a, b) => b.name.localeCompare(a.name));
  res.json(topics);
});

app.post('/api/generate/all', (req, res) => {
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
  spawnLog('generate:all', topic, ['src/cli/generateAll.ts', topic]);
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
