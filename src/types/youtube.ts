/**
 * YouTube Types
 * Type definitions for YouTube OAuth2 and upload integration
 */

/** YouTube OAuth2 configuration */
export interface YouTubeOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  refreshToken?: string;
  accessToken?: string;
  expiryDate?: number;
}

/** YouTube connection status */
export interface YouTubeConnectionStatus {
  connected: boolean;
  email?: string;
  channelTitle?: string;
  channelId?: string;
}

/** YouTube upload request */
export interface YouTubeUploadRequest {
  videoPath: string;
  title: string;
  description: string;
  tags: string;
  categoryId?: string;
  privacyStatus: 'public' | 'private' | 'unlisted';
  publishAt?: string; // ISO 8601 timestamp for scheduled publishing
  madeForKids: boolean;
}

/** YouTube upload result */
export interface YouTubeUploadResult {
  uploadId: string;
  videoId: string;
  videoUrl: string;
  status: 'uploaded' | 'scheduled';
  publishAt?: string;
}

/** YouTube thumbnail set request */
export interface YouTubeThumbnailRequest {
  videoId: string;
  thumbnailPath: string;
}

/** YouTube thumbnail set result */
export interface YouTubeThumbnailResult {
  etag: string;
  url?: string;
}

/** YouTube upload progress */
export interface YouTubeUploadProgress {
  bytesSent: number;
  totalBytes: number;
  percent: number;
}

/** YouTube upload history entry */
export interface YouTubeUploadHistory {
  id: string;
  videoId: string;
  videoUrl: string;
  title: string;
  status: 'READY' | 'UPLOADING' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';
  scheduledAt?: string;
  publishedAt?: string;
  createdAt: string;
  error?: string;
}

/** YouTube API error */
export interface YouTubeError extends Error {
  code?: number;
  errors?: Array<{ message: string; domain: string; reason: string }>;
}

// YouTube Data API v3 scopes
export const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
] as const;

// YouTube video category IDs (common ones)
export const YOUTUBE_CATEGORY_IDS = {
  'Film & Animation': '1',
  'Autos & Vehicles': '2',
  Music: '10',
  'Pets & Animals': '15',
  Sports: '17',
  'Travel & Events': '19',
  Gaming: '20',
  'People & Blogs': '22',
  Comedy: '23',
  Entertainment: '24',
  'News & Politics': '25',
  'Howto & Style': '26',
  Education: '27',
  'Science & Technology': '28',
} as const;

export type YouTubeCategoryId = (typeof YOUTUBE_CATEGORY_IDS)[keyof typeof YOUTUBE_CATEGORY_IDS];