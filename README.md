# AI Video Generator 🎬

> **End-to-end AI pipeline** that turns a topic into a polished vertical video (1080×1920, 30fps, 20s) with synchronized narration, captions, **YouTube Shorts metadata**, and **one-click YouTube upload** — built with Remotion, NVIDIA NIM, and macOS native TTS. Import your own script JSON, fetch trending topics, or let the AI write from scratch.

<p align="center">
  <img src="https://img.shields.io/badge/Remotion-4.0.539-00D4AA?style=for-the-badge&logo=remotion&logoColor=white" alt="Remotion">
  <img src="https://img.shields.io/badge/NVIDIA%20NIM-nemotron--3--ultra-76B900?style=for-the-badge&logo=nvidia&logoColor=white" alt="NVIDIA NIM">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/macOS-TTS-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS TTS">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License">
  <img src="https://img.shields.io/badge/PRs-Welcome-brightgreen?style=flat-square" alt="PRs Welcome">
  <img src="https://img.shields.io/badge/Status-Active-success?style=flat-square" alt="Status">
</p>

---

## 🎯 What It Does

| Input | Output |
|-------|--------|
| A **topic string** (e.g., `"AI in Gaming"`) | **MP4 video** (1080×1920, 30fps, 20s) with:<br>• 4 animated scenes<br>• Kinetic typography<br>• Synchronized narration audio<br>• WebVTT captions<br>• **YouTube Shorts metadata** (title, description, tags, pinned comment)<br>• **One-click YouTube upload** with OAuth2 + optional custom thumbnail |
| **Your own script JSON** (import) | **Audio + metadata** generated from your script — skip script generation entirely |
| **Trending topic** from Hacker News | Full pipeline (script → audio → metadata → video → upload) |

**Zero manual editing** — the entire pipeline runs from CLI or the web UI:

```bash
cd video
npm run generate:script "AI in Gaming"   # 1️⃣ LLM writes structured script
npm run generate:audio                   # 2️⃣ macOS `say` + ffmpeg → audio + captions
npm run generate:metadata                # 3️⃣ NVIDIA NIM → YouTube metadata
npx remotion render PixelPulseShort out.mp4 --enforce-audio-track  # 4️⃣ Remotion renders final video
npm run upload:drive -- "My Topic" --all  # 5️⃣ Upload to Google Drive (optional)
# NEW: Import your own script JSON
npm run generate:from-script "My Topic"   # 📥 Skip script gen, go straight to audio + metadata
```

---

## 🌟 New & Shiny

### 📥 Import Your Own Script
Got a script already? Drop it in as JSON and the pipeline will generate audio, captions, and YouTube metadata from it — no script generation needed. Perfect for bringing your own words to life.

```bash
npm run generate:from-script "My Custom Topic"
```

Reads `script.json` from `out/<topic>/`, validates it with Zod, normalizes frame/layout metadata, then spawns `generate:from-script` CLI which produces audio + captions + YouTube metadata. All streamed to the UI via SSE logs.

### 🦾 YouTube OAuth2 + Direct Upload
Connect your YouTube account through the UI and upload videos directly — with optional **scheduled publishing** (set a future `publishAt` time) and **Made for Kids** toggle. Upload history is tracked locally with status + links to your videos on YouTube.

### 📊 Auto-Populated YouTube Metadata
Select a generated video in the upload form and its title, description, and tags are auto-filled from the saved `youtube-metadata.json`. Hashtags `#pixelpulse #ai #techshorts` are appended to titles automatically.

### 🖼 Custom Thumbnail Upload
In the YouTube upload card, browse and select a local image (PNG/JPEG/WebP, max 2 MB, 16:9) as a custom thumbnail. It's uploaded together with the video and automatically set as the video's thumbnail on YouTube via the `thumbnails.set` API — no separate step needed.

### 🔥 Trending Tech Topics (with URLs)
Fetch real-time trending topics from Hacker News. Each topic now shows its source URL so you can read the original story before turning it into a video. Fallback curated list keeps things lively if HN is down.

### 🧠 Source Context (HN Posts + Comments)
When you pick a Hacker News trend, the UI can load the post body + top comments as **source context** for script generation — giving the LLM real material to work with instead of just a title.

### 🍭 Toast Notifications
Clean top-right toasts for refresh, copy, import, and upload actions. They slide in, stay for 5 seconds, then fade out gracefully.

### 📋 Copy Script to Clipboard
From the **Video Library**, click the 📋 button on any card to copy that topic's `script.json` straight to your clipboard.

### ♻️ Refresh Video List
In the YouTube upload section, click the refresh (⟳) button next to the "Select Video" dropdown to reload available videos without refreshing the whole page.

---

## 🏗 Architecture

```mermaid
flowchart LR
    A[Topic / Import JSON] --> B[NVIDIA NIM<br/>nemotron-3-ultra]
    B --> C[Script JSON<br/>4 scenes, Zod-validated]
    C --> D[generate:script CLI]
    D --> E[script.json + script.ts]
    C --> F[generate:audio CLI]
    F --> G[macOS say → AIFF]
    G --> H[ffmpeg → MP3]
    H --> I[audio-manifest.json + .ts]
    I --> J[captions.vtt]
    E --> K[Remotion Bundle]
    I --> K
    J --> K
    K --> L[npx remotion render]
    L --> M[final.mp4 ✨]
    C --> N[generate:metadata CLI]
    N --> O[youtube-metadata.json + .txt]
    M --> P[YouTube Upload<br/>OAuth2 + Scheduled]
    O --> P
    M --> Q[Google Drive ☁️]
    O --> Q
    P --> R[YouTube 📺]
    Q --> S[Google Drive ☁️]
```

### Key Design Decisions

| Layer | Technology | Why |
|-------|------------|-----|
| **LLM** | NVIDIA NIM (OpenAI-compatible) | Structured JSON output, single provider |
| **TTS** | macOS `say` + ffmpeg | Free, offline, high-quality voices |
| **Video** | Remotion 4.x | React-based, frame-accurate, programmatic |
| **Validation** | Zod v4 | Runtime schema safety |
| **Config** | JSON + TS modules | Bundle-time + runtime compatibility |
| **Auth** | YouTube OAuth2 | Secure, no password handling |
| **UI** | Vanilla JS + SSE | No build step, live log streaming |

---

## 🔥 Trending Tech Topics

Don't have a topic in mind? The UI includes a **Trending Tech Topics** card that fetches real-time trending topics from Hacker News (via the public Algolia API — no API key required).

### How it works

1. Open `http://localhost:3003` (start with `npm run server`)
2. Click **Fetch Trends** in the Trending Tech Topics card
3. Select a topic → it populates the topic input + loads HN source context (post body + top comments)
4. Click **Generate All** → runs the full pipeline (script → audio → metadata)
5. Click **Generate Video** → renders the MP4
6. Click **Play** → watch your video
7. Click **Upload to YouTube** → share it with the world

### Fallback

If the Hacker News API is unreachable or rate-limited, the UI falls back to a curated list of evergreen tech topics so the section never shows empty.

---

## 📋 Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| **Node.js** | ≥20.19 | `brew install node@20` |
| **npm** | ≥10 | Included with Node |
| **ffmpeg** | ≥6.0 | `brew install ffmpeg` |
| **macOS** | Any | Native `say` command |
| **NVIDIA NIM API Key** | — | See [Setup](#-setup) |
| **Google Cloud Project** | — | For YouTube OAuth2 (see below) |

> ⚠️ **macOS required** for TTS. Linux/Windows users: swap `say` for `piper`, `coqui`, or cloud TTS in `src/services/ttsGenerator.ts`.

---

## 🚀 Setup

```bash
# 1. Clone & enter
git clone <your-repo>
cd ai-code-video-test/video

# 2. Install deps
npm i --loglevel=error

# 3. Configure NVIDIA NIM
cp .env.example .env   # Create .env with your credentials
# Edit .env:
# NVIDIA_NIM_API_KEY=your_key_here
# NVIDIA_NIM_BASE_URL=https://integrate.api.nvidia.com/v1
# NVIDIA_NIM_MODEL=nvidia/nemotron-3-ultra-550b-a55b

# 4. Configure YouTube OAuth2 (for direct upload)
# GOOGLE_YOUTUBE_CLIENT_ID=your_youtube_client_id_here
# GOOGLE_YOUTUBE_CLIENT_SECRET=your_youtube_client_secret_here
# GOOGLE_YOUTUBE_REDIRECT_URI=http://localhost:3003/api/youtube/callback
# Enable YouTube Data API v3 in Google Cloud Console
# Set authorized redirect URI: http://localhost:3003/api/youtube/callback

# 5. Verify ffmpeg & say
ffmpeg -version
say "Hello world"  # Should speak
```

### .env.example

```bash
# NVIDIA NIM (required for script generation + metadata)
NVIDIA_NIM_API_KEY=
NVIDIA_NIM_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_NIM_MODEL=nvidia/nemotron-3-ultra-550b-a55b

# Video Configuration
VIDEO_WIDTH=1080
VIDEO_HEIGHT=1920
VIDEO_FPS=30
VIDEO_DURATION_SECONDS=20

# TTS Configuration (macOS say command)
TTS_VOICE=Samantha
TTS_RATE=200

# Gemini API Configuration (thumbnail generation)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash

# Output Directories
GENERATED_DIR=src/generated
AUDIO_DIR=public/audio

# Google Drive Configuration
GOOGLE_DRIVE_AUTH_TYPE=oauth2
GOOGLE_DRIVE_ENABLED=true
GOOGLE_DRIVE_CLIENT_ID=your_client_id_here
GOOGLE_DRIVE_CLIENT_SECRET=your_client_secret_here
GOOGLE_DRIVE_REFRESH_TOKEN=your_refresh_token_here
GOOGLE_DRIVE_REDIRECT_URI=http://localhost:3000/oauth2callback
GOOGLE_DRIVE_SERVICE_ACCOUNT_KEY_PATH=./google-service-account.json
GOOGLE_DRIVE_PARENT_FOLDER_ID=your_parent_folder_id_here

# YouTube OAuth2 Configuration (NEW)
GOOGLE_YOUTUBE_CLIENT_ID=your_youtube_client_id_here
GOOGLE_YOUTUBE_CLIENT_SECRET=your_youtube_client_secret_here
GOOGLE_YOUTUBE_REDIRECT_URI=http://localhost:3003/api/youtube/callback
```

---

## ⚡ Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | 🎞 Open Remotion Studio (live preview) |
| `npm run server` | 🖥 Start UI web server (port 3003) |
| `npm run generate:script "topic"` | 🤖 Generate script via NVIDIA NIM |
| `npm run generate:audio` | 🎙 Generate narration + captions |
| `npm run generate:metadata` | 📊 Generate YouTube Shorts metadata |
| `npm run generate:all "topic"` | 🔄 Run script + audio + metadata |
| `npm run generate:from-script "topic"` | 📥 Import script JSON → audio + metadata (skip script gen) |
| `npm run build` | 📦 Bundle for production |
| `npx remotion render PixelPulseShort out.mp4 --enforce-audio-track` | 🎬 Render final MP4 |
| `npm run lint` | 🔍 ESLint + TypeScript check |
| `npm run upload:drive [topic] [options]` | ☁️ Upload to Google Drive |
| `npm run upload:drive:test` | ☁️ Test Google Drive connection |

---

## 🖥 Running the UI & Remotion Studio

The app runs two separate processes in parallel:

| Terminal | Command | Port | Purpose |
|----------|---------|------|---------|
| 1 | `npm run server` | **3003** | **UI web server** — topic input, trending topics, import script, generate-all, YouTube upload, video playback |
| 2 | `npm run dev` | **3000** | **Remotion Studio** — live preview/edit of the video composition |

### Step-by-step

```bash
# Terminal 1 — Start the UI server
npm run server
# → http://localhost:3003

# Terminal 2 — Start Remotion Studio
npm run dev
# → http://localhost:3000
```

### UI (`http://localhost:3003`) — Full end-to-end flow:

**Create tab:**
1. Pick a source: **Trending** (fetch + select), **Custom** (type topic), or **Import** (paste script JSON)
2. Click **Generate All** → script + audio + metadata (or audio + metadata for imports)
3. Click **Generate Video** → renders MP4 via Remotion
4. Click **Generate Thumbnail** → creates YouTube Shorts thumbnail
5. Watch live logs in the sticky Generate panel

**Library tab:**
1. Browse your **Video Library** (sorted newest-first, searchable, filterable by Ready/Pending)
2. **Play** rendered videos, generate **Thumbnails**, **Copy Script** to clipboard
3. **Upload to YouTube** — select video, title/description/tags auto-populate, hashtags appended, browse and attach a custom thumbnail image, schedule or publish now
4. View **Upload History** with links to your YouTube videos (scrollable list)

**Remotion Studio (`http://localhost:3000`)** — Live preview of the `PixelPulseShort` composition. Use this to tweak visuals, see frame-accurate rendering, and iterate on the video component (`src/Short.tsx`).

### Quick Start (One-liner)

```bash
# Full pipeline: script + audio + metadata + render
npm run generate:all "AI in Gaming" && npx remotion render PixelPulseShort output/my-video.mp4 --enforce-audio-track

# Import your own script → audio + metadata (skip script gen)
npm run generate:from-script "My Topic"

# With Google Drive upload
npm run generate:all "AI in Gaming" && npx remotion render PixelPulseShort output/my-video.mp4 --enforce-audio-track && npm run upload:drive -- "AI in Gaming" --all
```

### YouTube Shorts Metadata

Generate optimized YouTube metadata (title, description, tags, pinned comment) from your script:

```bash
# Generate metadata for existing script
npm run generate:metadata

# Custom audience: gamers | tech | general | casual
npm run generate:metadata -- --audience tech

# Custom topic + instructions
npm run generate:metadata -- --topic "AI in Gaming" --custom-prompt "Focus on controversy"

# Just print to console
npm run generate:metadata -- --no-save
```

**Output Files:**
- `src/generated/youtube-metadata.json` — Structured (for automation)
- `src/generated/youtube-metadata.txt` — Human-readable (copy-paste ready)

### YouTube Upload (NEW)

1. Connect: Click **Connect YouTube** in the header → completes OAuth2 flow in browser
2. Select: Pick a generated video from the dropdown — title/description/tags auto-populate
3. Thumbnail: Browse and select a local image (PNG/JPEG/WebP, max 2 MB, 16:9) as a custom thumbnail — preview shows inline
4. Publish: Choose **Publish Now (Private)** or **Schedule Publishing** with a date/time
5. Upload: Click **Upload to YouTube** — video + thumbnail upload together, watch progress bar, see upload history with YouTube links

### Google Drive Upload

Upload generated content (script, audio, video) to Google Drive:

```bash
# Test connection
npm run upload:drive:test

# Upload all (script + audio + video) for a topic — auto-scans out/<topic>/
npm run upload:drive -- "AI Test Automation" --all

# Upload all topics in out/ sequentially
npm run upload:drive -- --all-topics

# Upload all topics with timestamp in folder names
npm run upload:drive -- --all-topics --timestamp

# Upload script only
npm run upload:drive -- "My Topic" --script

# Upload audio only
npm run upload:drive -- "My Topic" --audio

# Upload video only
npm run upload:drive -- "My Topic" --video out/video.mp4

# Upload to specific parent folder
npm run upload:drive -- "My Topic" --all --parent-folder 1abc2def...

# Upload with timestamp in folder name
npm run upload:drive -- "My Topic" --all --timestamp
```

Or, from the UI: open the **Library** tab and click **☁️ Upload All to Drive** (to the right of the "Video Library" title). This uploads every topic folder in `out/` sequentially to Google Drive and streams progress to the Logs panel.

**Upload creates:** A folder named `{topic}` under the parent folder (no timestamp by default — add `--timestamp` if you want one), containing:
- Script: `script.json`, `script.ts`, `composition-config.json`
- Audio: `audio-manifest.json`, `captions.vtt`, audio segment files
- Video: `video.mp4` (or your rendered file)

[Google Drive Setup](#-google-drive-setup) below for authentication details.

---

## 🔄 Pipeline Deep Dive

### 1. Script Generation (`generate:script`)

```typescript
// src/cli/generateScript.ts
const script = await generateScriptWithRetry({ topic, customPrompt });
```

**Output:** `src/generated/`
- `script.json` — Raw validated JSON
- `script.ts` — ES module export for browser
- `composition-config.json` — Shared config for Remotion

**Script Schema (Zod):**
```typescript
interface VideoScript {
  title: string;
  durationFrames: 600;      // 20s @ 30fps
  fps: 30;
  width: 1080;
  height: 1920;
  scenes: ScriptScene[4];   // Exactly 4 scenes
  metadata: { model, generatedAt, prompt, version };
  globalNarration: string;
}
```

**NEW — Source Context:** When generating from a Hacker News trend, the post body + top comments are fed to the LLM as context, producing richer, more informed scripts.

### 2. Audio Generation (`generate:audio`)

```typescript
// src/services/ttsGenerator.ts
const manifest = await generateAudioForScript(scenes, { voice: "Samantha", rate: 200 });
```

**Process per scene:**
1. `say -v Samantha -r 200 -o scene.aiff "narration text"`
2. `ffmpeg -i scene.aiff -c:a libmp3lame -b:a 128k scene.mp3`
3. `ffprobe` → exact duration (ms) → frame mapping

**Output:** `src/generated/`
- `audio/scene-{0..3}-{timestamp}.mp3`
- `audio-manifest.json` + `.ts` module
- `captions.vtt` — WebVTT synchronized to frames

**NEW — Import Path:** `generate:from-script` reads an existing `script.json`, skips step 1, and goes straight to audio + captions + metadata.

### 3. Video Rendering (`Short.tsx`)

```tsx
// Receives script + audioManifest via defaultProps
const scenes = script?.scenes ?? fallbackScenes;
const scene = scenes[Math.floor(frame / 150)];
```

- **Dynamic scenes** from script (not hardcoded)
- **AudioPlayer** reads manifest → plays correct segment per frame
- **Visual debug banner** shows `GENERATED: {title}` (green) or `FALLBACK` (red)

---

## 📁 Project Structure

```
video/
├── src/
│   ├── cli/
│   │   ├── generateAll.ts          # Orchestrates script → audio → metadata
│   │   ├── generateScript.ts       # NVIDIA NIM → script.json/.ts
│   │   ├── generateAudio.ts        # macOS say + ffmpeg → audio/
│   │   ├── generateMetadata.ts     # NIM → YouTube metadata
│   │   ├── generateFromScript.ts   # 📥 Import script JSON → audio + metadata (NEW)
│   │   └── uploadToDrive.ts        # Google Drive upload
│   ├── components/
│   │   └── AudioPlayer.tsx         # Frame-synced audio playback
│   ├── config/
│   │   └── video.ts                # Colors, durations, constants
│   ├── data/
│   │   └── sampleScript.ts         # Fallback script (never used if pipeline works)
│   ├── generated/                  # 📦 AUTO-GENERATED (gitignored)
│   │   ├── script.json / .ts
│   │   ├── audio-manifest.json / .ts
│   │   ├── composition-config.json
│   │   ├── captions.vtt
│   │   ├── youtube-metadata.json  # YouTube Shorts metadata
│   │   ├── youtube-metadata.txt   # Human-readable metadata
│   │   └── audio/*.mp3
│   ├── lib/
│   │   ├── output.ts               # Topic dir creation + render input refresh
│   │   └── prompts.ts              # LLM prompt templates (source context support)
│   ├── services/
│   │   ├── scriptGenerator.ts      # NIM chat completion + validation
│   │   ├── ttsGenerator.ts         # TTS orchestration
│   │   ├── googleDrive.ts          # Google Drive API service
│   │   ├── uploadManager.ts        # Upload orchestration
│   │   ├── metadataGenerator.ts    # YouTube metadata generation
│   │   └── youtube.ts              # 📺 YouTube OAuth2 + upload + history (NEW)
│   ├── types/
│   │   ├── script.ts               # Zod schemas (VideoScript, AudioManifest…)
│   │   ├── googleDrive.ts          # Google Drive types
│   │   ├── metadata.ts             # YouTube metadata types
│   │   └── youtube.ts              # 📺 YouTube types (NEW)
│   ├── Composition.tsx             # Bundle-time metadata (calculateMetadata)
│   ├── Root.tsx                    # Remotion entry point (registers Composition)
│   ├── Short.tsx                   # Main video component
│   ├── server.ts                   # Express UI + API server (port 3003)
│   └── index.ts                    # registerRoot(RemotionRoot)
├── ui/
│   └── index.html                  # Vanilla JS web UI (Create/Library tabs, toasts, etc.)
├── output/                         # 📦 Rendered MP4s (gitignored)
├── remotion.config.ts             # Rspack config
├── tsconfig.json
└── package.json
```

---

## 🎨 Customization

### Change Visual Theme
Edit `src/config/video.ts`:
```typescript
export const VIDEO_CONFIG = {
  colors: {
    bg: "#080816",
    white: "#F5F5F5",
    cyan: "#00EBFF",
    violet: "#9B7BFF",
    muted: "#6B6B8A",
  },
  sceneDurationFrames: 150,
  durationInFrames: 600,
};
```

### Change TTS Voice
```bash
# List voices: say -v "?"
npm run generate:audio -- --voice "Alex" --rate 180
```

### Change Video Dimensions
Update `VIDEO_CONFIG` and `VideoScript` schema — all dimensions flow from there.

---

## 🐛 Troubleshooting

| Issue | Fix |
|-------|-----|
| `Missing script: generate:script` | Run from `video/` directory, not repo root |
| `Cannot find module './generated/script'` | Run `npm run generate:script` first |
| Audio missing in output | Use `--enforce-audio-track` flag on render |
| `say` command not found | macOS only — install ffmpeg: `brew install ffmpeg` |
| NIM API 401/429 | Check `.env` key, verify quota at NVIDIA dashboard |
| TypeScript errors on `fs`/`path` | Ensure imports only in Node-only files (CLI, Composition.tsx) |
| Green banner shows `FALLBACK` | `generate:script` + `generate:audio` not run, or config stale |
| Google Drive upload fails | Verify OAuth2 credentials, check folder permissions, ensure refresh token is valid |
| Metadata generation fails | Check NVIDIA_NIM_API_KEY, verify .env loaded, check NIM quota |
| YouTube OAuth2 fails | Verify `GOOGLE_YOUTUBE_*` env vars, enable YouTube Data API v3, set redirect URI |
| Toast not showing | Ensure UI is served from `http://localhost:3003` (secure context for clipboard) |

### Debug Checklist

```bash
# 1. Verify generated files exist
ls -la src/generated/

# 2. Check script is valid JSON
cat src/generated/script.json | jq '.scenes | length'  # Should be 4

# 3. Verify audio manifest
cat src/generated/audio-manifest.json | jq '.segments | length'  # Should be 4

# 4. Test render with verbose output
npx remotion render PixelPulseShort out.mp4 --enforce-audio-track --log-level verbose

# 5. Check YouTube connection
curl http://localhost:3003/api/youtube/status
```

---

## ☁️ Google Drive Setup

The upload feature uses **OAuth2** authentication (recommended for personal use) or **Service Account** (for CI/CD).

### Option 1: OAuth2 (Personal Use)

1. **Create OAuth 2.0 Credentials:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing
   - Enable **Google Drive API**
   - Go to **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth client ID**
   - Application type: **Desktop app**
   - Note down **Client ID** and **Client Secret**

2. **Get Refresh Token:**
   ```bash
   # Generate auth URL (run in Node.js)
   node -e "
   const {google} = require('googleapis');
   const oauth2Client = new google.auth.OAuth2(
     'YOUR_CLIENT_ID',
     'YOUR_CLIENT_SECRET',
     'http://localhost:3000/oauth2callback'
   );
   const url = oauth2Client.generateAuthUrl({
     access_type: 'offline',
     scope: ['https://www.googleapis.com/auth/drive.file'],
     prompt: 'consent'
   });
   console.log(url);
   "
   ```
   - Visit the printed URL in browser
   - Sign in and grant permission
   - Copy the `code` parameter from the redirect URL (e.g., `http://localhost:3000/oauth2callback?code=4/0AWg...`)

3. **Exchange Code for Refresh Token:**
   ```bash
   node -e "
   const {google} = require('googleapis');
   const oauth2Client = new google.auth.OAuth2(
     'YOUR_CLIENT_ID',
     'YOUR_CLIENT_SECRET',
     'http://localhost:3000/oauth2callback'
   );
   oauth2Client.getToken('YOUR_AUTH_CODE').then(({tokens}) => {
     console.log('REFRESH_TOKEN:', tokens.refresh_token);
   });
   "
   ```

4. **Configure `.env`:**
   ```bash
   GOOGLE_DRIVE_AUTH_TYPE=oauth2
   GOOGLE_DRIVE_CLIENT_ID=your_client_id
   GOOGLE_DRIVE_CLIENT_SECRET=your_client_secret
   GOOGLE_DRIVE_REFRESH_TOKEN=your_refresh_token
   GOOGLE_DRIVE_PARENT_FOLDER_ID=your_parent_folder_id  # Optional
   ```

5. **Create Parent Folder (Optional):**
   - Create a folder in Google Drive (e.g., "AI Video Output")
   - Get folder ID from URL: `https://drive.google.com/drive/folders/FOLDER_ID_HERE`
   - Share folder with your OAuth2 account (it's your account, so automatic)

### Option 2: Service Account (CI/CD / Automation)

1. **Create Service Account:**
   - In Google Cloud Console → **IAM & Admin** → **Service Accounts** → **Create Service Account**
   - Grant **Editor** role (or custom role with Drive permissions)
   - Create **JSON Key** → Download and save as `google-service-account.json` in project root

2. **Share Drive Folder with Service Account:**
   - In Google Drive, right-click your parent folder → **Share**
   - Add service account email (e.g., `my-svc@project.iam.gserviceaccount.com`)
   - Give **Editor** access

3. **Configure `.env`:**
   ```bash
   GOOGLE_DRIVE_AUTH_TYPE=service_account
   GOOGLE_DRIVE_SERVICE_ACCOUNT_KEY_PATH=./google-service-account.json
   GOOGLE_DRIVE_PARENT_FOLDER_ID=your_parent_folder_id
   ```

### Test Connection

```bash
npm run upload:drive:test
```

Should output: `✅ Connected to Google Drive successfully`

---

## 📺 YouTube Setup (NEW)

1. **Create OAuth 2.0 Credentials:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Enable **YouTube Data API v3**
   - Go to **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth client ID**
   - Application type: **Web application**
   - Add authorized redirect URI: `http://localhost:3003/api/youtube/callback`
   - Note down **Client ID** and **Client Secret**

2. **Configure `.env`:**
   ```bash
   GOOGLE_YOUTUBE_CLIENT_ID=your_youtube_client_id
   GOOGLE_YOUTUBE_CLIENT_SECRET=your_youtube_client_secret
   GOOGLE_YOUTUBE_REDIRECT_URI=http://localhost:3003/api/youtube/callback
   ```

3. **Connect in UI:**
   - Start server: `npm run server`
   - Open `http://localhost:3003`
   - Click **Connect YouTube** in the header
   - Complete the OAuth flow in your browser
   - Return to the UI — upload section appears automatically

---

## 📄 License

MIT License — see [LICENSE](../LICENSE) for details.

> **Note:** Remotion requires a [company license](https://www.remotion.dev/pricing) for commercial use (revenue >$100k/yr or team >3). Personal/educational use is free.

---

## 🙏 Credits

- **Remotion** — Programmatic video in React
- **NVIDIA NIM** — Nemotron 3 Ultra for structured generation
- **Zod** — TypeScript-first schema validation
- **macOS `say`** — Surprisingly great free TTS
- **Google Drive API** — Cloud storage for generated content
- **YouTube Data API v3** — Direct video upload from the UI
- **googleapis** — Node.js client for Google APIs
- **Hacker News (Algolia)** — Trending topic source

---

<p align="center">
  <strong>Built with ❤️ for developers who hate manual video editing.</strong><br>
  Import • Generate • Render • Upload • Repeat 🚀
</p>