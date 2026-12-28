/**
 * YouTube Service
 * Handles OAuth2 authentication, token management, and connection status for YouTube Data API v3.
 *
 * All credentials and tokens are stored server-side only. Never exposed to frontend JavaScript.
 * Follows the same patterns as src/services/googleDrive.ts for OAuth2.
 */

import { google, youtube_v3 } from 'googleapis';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { randomUUID } from 'crypto';
import Database from 'better-sqlite3';
import {
  YouTubeOAuthConfig,
  YouTubeConnectionStatus,
  YouTubeError,
  YouTubeThumbnailRequest,
  YouTubeThumbnailResult,
  YOUTUBE_SCOPES,
} from '../types/youtube.js';

// Token storage file (gitignored via src/generated/)
const TOKENS_FILE = resolve('src/generated/youtube-tokens.json');

// Upload history SQLite database (gitignored via src/generated/)
const DB_FILE = resolve('src/generated/youtube-upload-history.sqlite');

const db = new Database(DB_FILE);

db.exec(`
  CREATE TABLE IF NOT EXISTS upload_history (
    id TEXT PRIMARY KEY,
    videoId TEXT DEFAULT '',
    videoUrl TEXT DEFAULT '',
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'UPLOADING',
    scheduledAt TEXT,
    publishedAt TEXT,
    createdAt TEXT NOT NULL,
    error TEXT
  )
`);

/**
 * Load stored YouTube OAuth tokens from disk.
 * Returns null if no tokens exist.
 */
function loadStoredTokens(): YouTubeOAuthConfig | null {
  if (!existsSync(TOKENS_FILE)) {
    return null;
  }
  try {
    return JSON.parse(readFileSync(TOKENS_FILE, 'utf-8'));
  } catch {
    return null;
  }
}

/**
 * Save YouTube OAuth tokens to disk.
 * Tokens are stored server-side only and gitignored.
 */
function saveTokens(tokens: YouTubeOAuthConfig): void {
  mkdirSync(resolve('src/generated'), { recursive: true });
  writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 2));
}

/**
 * Clear stored YouTube tokens (disconnect).
 */
function clearTokens(): void {
  if (existsSync(TOKENS_FILE)) {
    try {
      unlinkSync(TOKENS_FILE);
    } catch {
      // Ignore if file doesn't exist or can't be deleted
    }
  }
}

/**
 * Create an authenticated YouTube API client from stored tokens.
 * Returns null if no tokens are available (not connected).
 */
export function createYouTubeClient(): youtube_v3.Youtube | null {
  const tokens = loadStoredTokens();
  if (!tokens || !tokens.clientId || !tokens.clientSecret || !tokens.refreshToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(
    tokens.clientId,
    tokens.clientSecret,
    tokens.redirectUri || 'http://localhost:3003/api/youtube/callback',
  );

  // Set credentials with refresh token; googleapis handles auto-refresh
  oauth2Client.setCredentials({
    refresh_token: tokens.refreshToken,
    access_token: tokens.accessToken,
    expiry_date: tokens.expiryDate,
  });

  return google.youtube({ version: 'v3', auth: oauth2Client });
}

/**
 * Generate the OAuth2 authorization URL for initial YouTube connection.
 * User visits this URL, authorizes, and is redirected to the callback endpoint.
 */
export function generateYouTubeAuthUrl(config: {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): string {
  const oauth2Client = new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUri || 'http://localhost:3003/api/youtube/callback',
  );

  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: YOUTUBE_SCOPES,
    prompt: 'consent',
  });
}

/**
 * Exchange an authorization code for refresh and access tokens.
 * Stores tokens server-side for future use.
 */
export async function exchangeCodeForTokens(
  code: string,
  config: { clientId: string; clientSecret: string; redirectUri: string },
): Promise<YouTubeOAuthConfig> {
  const oauth2Client = new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUri || 'http://localhost:3003/api/youtube/callback',
  );

  const { tokens } = await oauth2Client.getToken(code);

  const savedConfig: YouTubeOAuthConfig = {
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    redirectUri: config.redirectUri,
    refreshToken: tokens.refresh_token || undefined,
    accessToken: tokens.access_token || undefined,
    expiryDate: tokens.expiry_date || undefined,
  };

  saveTokens(savedConfig);
  return savedConfig;
}

/**
 * Check YouTube connection status.
 * Returns connected status and channel info if authenticated.
 */
export async function getYouTubeConnectionStatus(): Promise<YouTubeConnectionStatus> {
  const youtube = createYouTubeClient();
  if (!youtube) {
    return { connected: false };
  }

  try {
    const response = await youtube.channels.list({
      part: ['snippet'],
      mine: true,
    });

    const channel = response.data.items?.[0];
    if (!channel) {
      return { connected: false };
    }

    return {
      connected: true,
      email: undefined, // YouTube API doesn't return email via channels.list
      channelTitle: channel.snippet?.title,
      channelId: channel.id || undefined,
    };
  } catch {
    return { connected: false };
  }
}

/**
 * Disconnect YouTube by clearing stored tokens.
 */
export function disconnectYouTube(): void {
  clearTokens();
}

/**
 * Check if YouTube is currently connected (tokens exist).
 */
export function isYouTubeConnected(): boolean {
  return loadStoredTokens() !== null;
}

// ============================================================================
// Upload History Persistence (SQLite)
// ============================================================================

/**
 * Add a new upload history entry.
 */
export function addUploadHistoryEntry(entry: YouTubeUploadHistory): void {
  db.prepare(`
    INSERT INTO upload_history (id, videoId, videoUrl, title, status, scheduledAt, publishedAt, createdAt, error)
    VALUES (@id, @videoId, @videoUrl, @title, @status, @scheduledAt, @publishedAt, @createdAt, @error)
  `).run(entry);
}

/**
 * Update an existing upload history entry by id.
 */
export function updateUploadHistoryEntry(
  id: string,
  updates: Partial<YouTubeUploadHistory>,
): void {
  const keys = Object.keys(updates).filter(
    (k) => k !== 'id' && updates[k as keyof YouTubeUploadHistory] !== undefined,
  );
  if (keys.length === 0) return;

  const setClause = keys.map((k) => k + ' = @' + k).join(', ');
  db.prepare('UPDATE upload_history SET ' + setClause + ' WHERE id = @id').run({
    ...updates,
    id,
  });
}

/**
 * Get upload history, sorted newest first.
 */
export function getUploadHistory(): YouTubeUploadHistory[] {
  const rows = db
    .prepare('SELECT * FROM upload_history ORDER BY createdAt DESC')
    .all() as YouTubeUploadHistory[];
  return rows;
}

// ============================================================================
// Upload Progress Tracking (in-memory, for real-time progress polling)
// ============================================================================

const uploadProgressMap = new Map<string, YouTubeUploadProgress>();

/**
 * Get upload progress for a given upload ID.
 */
export function getUploadProgress(uploadId: string): YouTubeUploadProgress | null {
  return uploadProgressMap.get(uploadId) || null;
}

// ============================================================================
// Video Upload
// ============================================================================

/**
 * Upload a video to YouTube using resumable upload.
 *
 * Supports:
 *   - Resumable uploads (for files > 5MB, handled by googleapis internally)
 *   - Progress reporting via onProgress callback
 *   - Scheduled publishing (privacyStatus=private + publishAt in the future)
 *   - Metadata: title, description, tags, categoryId, madeForKids
 *
 * Throws if YouTube is not connected or the video file doesn't exist.
 */
export async function uploadVideo(
  request: YouTubeUploadRequest,
  onProgress?: (progress: YouTubeUploadProgress) => void,
): Promise<YouTubeUploadResult> {
  const youtube = createYouTubeClient();
  if (!youtube) {
    throw new Error('YouTube not connected. Connect your YouTube account first.');
  }

  // Validate that the video file exists
  let fileSize = 0;
  try {
    fileSize = statSync(request.videoPath).size;
  } catch {
    throw new Error('Video file not found: ' + request.videoPath);
  }

  // Validate scheduled publishing time is in the future
  if (request.publishAt) {
    const scheduledTime = new Date(request.publishAt).getTime();
    if (isNaN(scheduledTime) || scheduledTime <= Date.now()) {
      throw new Error('Scheduled publishing time must be in the future');
    }
  }

  const uploadId = randomUUID();

  // Parse tags from comma-separated string into array
  const tags = request.tags
    ? request.tags.split(',').map((t) => t.trim()).filter(Boolean)
    : undefined;

  const requestBody = {
    snippet: {
      title: request.title,
      description: request.description,
      tags,
      categoryId: request.categoryId || '22', // People & Blogs
    },
    status: {
      privacyStatus: request.privacyStatus,
      ...(request.publishAt ? { publishAt: request.publishAt } : {}),
      selfDeclaredMadeForKids: request.madeForKids,
    },
  };

  const media = {
    mimeType: 'video/mp4',
    body: createReadStream(request.videoPath),
  };

  // Add initial history entry
  const historyEntry: YouTubeUploadHistory = {
    id: uploadId,
    videoId: '',
    videoUrl: '',
    title: request.title,
    status: 'UPLOADING',
    scheduledAt: request.publishAt,
    publishedAt: request.publishAt || new Date().toISOString(),
    createdAt: new Date().toISOString(),
    error: null,
  };
  addUploadHistoryEntry(historyEntry);

  try {
    const response = await youtube.videos.insert({
      part: ['snippet,status'],
      requestBody,
      media,
    }, {
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.bytesRead !== undefined) {
          const progress: YouTubeUploadProgress = {
            bytesSent: progressEvent.bytesRead,
            totalBytes: progressEvent.totalBytes ?? fileSize,
            percent: Math.round(
              (progressEvent.bytesRead / (progressEvent.totalBytes ?? fileSize)) * 100,
            ),
          };
          uploadProgressMap.set(uploadId, progress);
          onProgress(progress);
        }
      },
    });

    const video = response.data;
    const videoId = video.id!;
    const videoUrl = 'https://www.youtube.com/watch?v=' + videoId;

    // Update history with success
    updateUploadHistoryEntry(uploadId, {
      videoId,
      videoUrl,
      status: request.publishAt ? 'SCHEDULED' : 'PUBLISHED',
      publishedAt: request.publishAt ? undefined : new Date().toISOString(),
    });

    uploadProgressMap.delete(uploadId);

    return {
      uploadId,
      videoId,
      videoUrl,
      status: request.publishAt ? 'scheduled' : 'uploaded',
      publishAt: request.publishAt,
    };
  } catch (error) {
    // Update history with failure
    updateUploadHistoryEntry(uploadId, {
      status: 'FAILED',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    uploadProgressMap.delete(uploadId);
    throw error;
  }
}

// ============================================================================
// Thumbnail Upload
// ============================================================================

/**
 * Set a custom thumbnail for an uploaded YouTube video.
 *
 * Requires the video to already exist on YouTube (videoId from uploadVideo).
 * Thumbnail must be JPEG or PNG, max 2 MB, max 1280x720, 16:9 aspect ratio.
 *
 * Throws if YouTube is not connected or the thumbnail file doesn't exist.
 */
function mimeTypeFromPath(thumbnailPath: string): string {
  const ext = thumbnailPath.toLowerCase().split('.').pop() ?? '';
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'bmp':
      return 'image/bmp';
    case 'gif':
      return 'image/gif';
    default:
      return 'application/octet-stream';
  }
}

/**
 * Wait for a YouTube video to finish processing and be ready for custom thumbnails.
 * YouTube rejects thumbnails.set until status.uploadStatus === 'uploaded'.
 */
async function waitForYouTubeVideoReady(
  youtube: any,
  videoId: string,
  maxWaitMs = 120000, // 2 minutes
  pollIntervalMs = 5000, // 5 seconds
): Promise<void> {
  const startTime = Date.now();
  let pollCount = 0;
  console.log(`[YouTube Thumbnail] Waiting for video ${videoId} to be ready for thumbnails (max ${maxWaitMs / 1000}s)...`);
  while (Date.now() - startTime < maxWaitMs) {
    pollCount++;
    try {
      const response = await youtube.videos.list({
        part: ['status'],
        id: [videoId],
      });
      const item = response.data.items?.[0];
      const status = item?.status?.uploadStatus ?? 'unknown';
      console.log(`[YouTube Thumbnail] Poll #${pollCount}: video ${videoId} uploadStatus = ${status}`);
      if (status === 'uploaded') {
        console.log(`[YouTube Thumbnail] Video ${videoId} is ready for thumbnails after ${pollCount} polls`);
        return; // Video is ready for thumbnails
      }
      // Still processing — keep polling
    } catch (err) {
      console.log(`[YouTube Thumbnail] Poll #${pollCount}: error checking video status: ${err instanceof Error ? err.message : String(err)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
  console.log(`[YouTube Thumbnail] Video ${videoId} did not become ready within ${maxWaitMs / 1000}s after ${pollCount} polls`);
  throw new Error(`Video ${videoId} did not become ready for thumbnail within ${maxWaitMs / 1000}s`);
}

export async function setThumbnail(
  request: YouTubeThumbnailRequest,
): Promise<YouTubeThumbnailResult> {
  console.log(`[YouTube Thumbnail] setThumbnail START: videoId=${request.videoId}, file=${request.thumbnailPath}`);

  const youtube = createYouTubeClient();
  if (!youtube) {
    throw new Error('YouTube not connected. Connect your YouTube account first.');
  }

  // Validate that the thumbnail file exists
  let fileSize = 0;
  try {
    fileSize = statSync(request.thumbnailPath).size;
  } catch {
    throw new Error('Thumbnail file not found: ' + request.thumbnailPath);
  }
  console.log(`[YouTube Thumbnail] File ${request.thumbnailPath} exists, size=${fileSize} bytes`);

  // YouTube thumbnail max size is 2 MB
  if (fileSize > 15 * 1024 * 1024) {
    throw new Error('Thumbnail file too large. Max 15 MB allowed.');
  }

  // Wait for the video to finish processing before setting a thumbnail
  console.log(`[YouTube Thumbnail] Waiting for video ${request.videoId} to be ready...`);
  await waitForYouTubeVideoReady(youtube, request.videoId);

  console.log(`[YouTube Thumbnail] Video ${request.videoId} is ready, calling thumbnails.set...`);

  const response: any = await (youtube.thumbnails.set as any)({
    part: ['snippet'],
    videoId: request.videoId,
    media: {
      mimeType: mimeTypeFromPath(request.thumbnailPath),
      body: createReadStream(request.thumbnailPath),
    },
  });

  console.log(`[YouTube Thumbnail] Thumbnail set SUCCESS for video ${request.videoId}: etag=${response.data.etag}, url=${response.data.items?.[0]?.url}`);

  return {
    etag: response.data.etag!,
    url: response.data.items?.[0]?.url,
  };
}