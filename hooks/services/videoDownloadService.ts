import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "../supabase";
import {
  ensureDirectoryExists,
  getMetadataPath,
  getVideoStoragePath,
} from "./secureStorage";

export interface DownloadProgress {
  videoId: string;
  progress: number;
  status: "downloading" | "completed" | "error" | "paused" | "pending";
  error?: string;
  bytesDownloaded?: number;
  totalBytes?: number;
}

export interface DownloadMetadata {
  videoId: string;
  userId: string;
  libraryId: string;
  downloadedAt: string;
  fileSize: number;
  expiresAt?: string;
  filePath?: string; // Path to the downloaded video file
  // Full video data from database
  videoData?: {
    id: string;
    title?: string;
    description?: string;
    views?: number;
    course?: string;
    chapter?: string;
    order?: number;
    created_at?: string;
    thumbnail?: string;
    duration?: number;
    [key: string]: any; // Allow additional fields
  };
}

// ============================================
// 1. DOWNLOAD MANAGER - Centralized Control
// ============================================

interface DownloadTask {
  videoId: string;
  downloadResumable: FileSystem.DownloadResumable;
  controller: AbortController;
  status: "pending" | "downloading" | "paused" | "completed" | "error";
  progress: number;
}

class DownloadManager {
  private tasks = new Map<string, DownloadTask>();
  private progressThrottle = new Map<string, number>();

  async startDownload(
    videoId: string,
    url: string,
    filePath: string,
    onProgress: (progress: number) => void
  ) {
    // Cancel existing download for this video
    await this.cancelDownload(videoId);

    const controller = new AbortController();

    const downloadResumable = FileSystem.createDownloadResumable(
      url,
      filePath,
      {},
      (downloadProgress) => {
        // Check if cancelled - stop processing if so
        if (controller.signal.aborted) {
          return;
        }

        // Throttle progress updates to max 2/second (500ms) to prevent JS blocking
        const now = Date.now();
        const lastUpdate = this.progressThrottle.get(videoId) || 0;

        if (now - lastUpdate < 500) return; // 500ms throttle for better performance

        this.progressThrottle.set(videoId, now);

        const progress =
          downloadProgress.totalBytesExpectedToWrite > 0
            ? (downloadProgress.totalBytesWritten /
                downloadProgress.totalBytesExpectedToWrite) *
              100
            : 0;

        // Use setTimeout to defer progress update to next event loop tick
        setTimeout(() => {
          // Double-check cancellation before calling progress callback
          if (!controller.signal.aborted) {
            onProgress(Math.round(progress));
          }
        }, 0);
      }
    );

    this.tasks.set(videoId, {
      videoId,
      downloadResumable,
      controller,
      status: "downloading",
      progress: 0,
    });

    try {
      const result = await downloadResumable.downloadAsync();

      // Check if cancelled during download
      if (controller.signal.aborted) {
        // Clean up partial download
        if (result?.uri) {
          try {
            await FileSystem.deleteAsync(result.uri, { idempotent: true });
          } catch {
            // Ignore cleanup errors
          }
        }
        throw new Error("Download cancelled");
      }

      const task = this.tasks.get(videoId);
      if (task) {
        task.status = "completed";
        task.progress = 100;
      }

      return result;
    } catch (error) {
      const task = this.tasks.get(videoId);

      // If cancelled, clean up task
      if (controller.signal.aborted) {
        this.tasks.delete(videoId);
        this.progressThrottle.delete(videoId);
        throw new Error("Download cancelled");
      }

      if (task) {
        task.status = "error";
      }
      throw error;
    }
  }

  async cancelDownload(videoId: string): Promise<boolean> {
    const task = this.tasks.get(videoId);
    if (!task) return false;

    try {
      // Abort controller first to signal cancellation
      task.controller.abort();

      // Pause the download and wait for it to complete
      try {
        await task.downloadResumable.pauseAsync();
      } catch {
        // If pause fails, try to cancel anyway
      }

      // Clean up
      this.tasks.delete(videoId);
      this.progressThrottle.delete(videoId);

      return true;
    } catch {
      // Clean up even on error
      this.tasks.delete(videoId);
      this.progressThrottle.delete(videoId);
      return false;
    }
  }

  async pauseDownload(videoId: string): Promise<boolean> {
    const task = this.tasks.get(videoId);
    if (!task) return false;

    try {
      await task.downloadResumable.pauseAsync();
      task.status = "paused";
      return true;
    } catch {
      return false;
    }
  }

  async resumeDownload(videoId: string): Promise<boolean> {
    const task = this.tasks.get(videoId);
    if (!task) return false;

    try {
      await task.downloadResumable.resumeAsync();
      task.status = "downloading";
      return true;
    } catch {
      return false;
    }
  }

  getTask(videoId: string): DownloadTask | undefined {
    return this.tasks.get(videoId);
  }

  cleanup() {
    // Cancel all active downloads
    this.tasks.forEach((task) => {
      task.controller.abort();
    });
    this.tasks.clear();
    this.progressThrottle.clear();
  }
}

// Singleton instance
export const downloadManager = new DownloadManager();

// ============================================
// 2. METADATA CACHE - Reduce File I/O
// ============================================

class MetadataCache {
  private cache = new Map<string, DownloadMetadata>();
  private lastFetch = new Map<string, number>();
  private CACHE_TTL = 30000; // 30 seconds

  getCacheKey(userId: string, videoId: string): string {
    return `${userId}:${videoId}`;
  }

  async get(userId: string, videoId: string): Promise<DownloadMetadata | null> {
    const key = this.getCacheKey(userId, videoId);
    const cached = this.cache.get(key);
    const lastFetch = this.lastFetch.get(key) || 0;

    // Return cached if fresh, but still validate file exists
    if (cached && Date.now() - lastFetch < this.CACHE_TTL) {
      // Validate actual video file exists (ignore expiresAt - it's only for download token)
      const fileExists = await validateDownloadedFileExists(cached);
      if (!fileExists) {
        // File missing, clear cache
        this.cache.delete(key);
        this.lastFetch.delete(key);
        return null;
      }
      return cached;
    }

    // Fetch from disk (async, non-blocking)
    try {
      const metadataPath = getMetadataPath(userId, videoId);
      const fileInfo = await FileSystem.getInfoAsync(metadataPath);

      if (!fileInfo.exists) {
        this.cache.delete(key);
        this.lastFetch.delete(key);
        return null;
      }

      const content = await FileSystem.readAsStringAsync(metadataPath);
      const metadata = JSON.parse(content);

      // Validate actual video file exists (ignore expiresAt - it's only for download token)
      const fileExists = await validateDownloadedFileExists(metadata);
      if (!fileExists) {
        // File missing, clear cache
        this.cache.delete(key);
        this.lastFetch.delete(key);
        return null;
      }

      // Update cache
      this.cache.set(key, metadata);
      this.lastFetch.set(key, Date.now());

      return metadata;
    } catch {
      // Clear cache on error
      this.cache.delete(key);
      this.lastFetch.delete(key);
      return null;
    }
  }

  async set(
    userId: string,
    videoId: string,
    metadata: DownloadMetadata
  ): Promise<void> {
    const key = this.getCacheKey(userId, videoId);

    // Update cache immediately (synchronous)
    this.cache.set(key, metadata);
    this.lastFetch.set(key, Date.now());

    // Write to disk asynchronously (non-blocking)
    const metadataPath = getMetadataPath(userId, videoId);
    // Don't await - let it write in background
    FileSystem.writeAsStringAsync(metadataPath, JSON.stringify(metadata)).catch(
      () => {
        // Silent fail - cache is already updated
      }
    );
  }

  invalidate(userId: string, videoId: string) {
    const key = this.getCacheKey(userId, videoId);
    this.cache.delete(key);
    this.lastFetch.delete(key);
  }

  clear() {
    this.cache.clear();
    this.lastFetch.clear();
  }
}

export const metadataCache = new MetadataCache();

const SUPABASE_FUNCTIONS_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") || "";

/**
 * Validate that the actual video file exists (not just metadata)
 * Note: expiresAt is ignored - it's only for download token, not file expiration
 * Downloaded files should work indefinitely as long as they exist on disk
 */
async function validateDownloadedFileExists(
  metadata: DownloadMetadata | null
): Promise<boolean> {
  if (!metadata || !metadata.filePath) return false;
  try {
    const fileInfo = await FileSystem.getInfoAsync(metadata.filePath);
    return fileInfo.exists && "size" in fileInfo && (fileInfo.size || 0) > 0;
  } catch {
    return false;
  }
}

/**
 * Generate secure video token from Supabase Edge Function
 */
export async function generateVideoToken(
  videoId: string,
  libraryId: string,
  expiresIn: number = 3600
): Promise<{
  token: string;
  expires: number;
  libraryId: string;
  cdnHostname: string;
}> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("User not authenticated");
    }

    const requestUrl = `${SUPABASE_FUNCTIONS_URL}/functions/v1/generate-video-token`;

    const response = await fetch(requestUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
      },
      body: JSON.stringify({
        videoId,
        libraryId,
        expiresIn,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `Token generation failed: ${response.statusText}`
      );
    }

    const data = await response.json();
    return {
      token: data.token,
      expires: data.expires,
      libraryId: data.libraryId || libraryId,
      cdnHostname: data.cdnHostname,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Check if video is downloaded
 * Validates both metadata AND actual video file exist
 * Note: expiresAt is ignored - it's only for download token, not file expiration
 */
export async function isVideoDownloaded(
  userId: string,
  videoId: string
): Promise<boolean> {
  try {
    const metadata = await metadataCache.get(userId, videoId);
    if (!metadata) return false;
    // Validate actual file exists, not just metadata
    return await validateDownloadedFileExists(metadata);
  } catch (error) {
    console.error("Error checking if video is downloaded:", error);
    return false;
  }
}

/**
 * Get download metadata (uses cache)
 */
export async function getDownloadMetadata(
  userId: string,
  videoId: string
): Promise<DownloadMetadata | null> {
  return metadataCache.get(userId, videoId);
}

/**
 * Get all downloaded videos for a user (batch loading with cache)
 */
export async function getDownloadedVideos(
  userId: string
): Promise<DownloadMetadata[]> {
  return getDownloadedVideosBatch(userId);
}

/**
 * Batch metadata loading - loads all metadata in parallel using cache
 * Filters out downloads where actual video files don't exist
 * Note: expiresAt is ignored - it's only for download token, not file expiration
 */
export async function getDownloadedVideosBatch(
  userId: string
): Promise<DownloadMetadata[]> {
  try {
    const basePath = `${FileSystem.documentDirectory || ""}videos/${userId}/`;
    const dirInfo = await FileSystem.getInfoAsync(basePath);

    if (!dirInfo.exists) {
      return [];
    }

    const videoDirs = await FileSystem.readDirectoryAsync(basePath);

    // Load all metadata in parallel
    const metadataPromises = videoDirs.map((videoId) =>
      metadataCache.get(userId, videoId)
    );

    const results = await Promise.all(metadataPromises);

    // Filter out null results and validate files exist
    // This ensures only valid downloads with actual files are returned
    const validDownloads = await Promise.all(
      results
        .filter((meta): meta is DownloadMetadata => meta !== null)
        .map(async (meta) => {
          const fileExists = await validateDownloadedFileExists(meta);
          return fileExists ? meta : null;
        })
    );

    return validDownloads.filter(
      (meta): meta is DownloadMetadata => meta !== null
    );
  } catch (error) {
    console.error("Error loading downloads batch:", error);
    return [];
  }
}

/**
 * Delete downloaded video
 */
export async function deleteDownload(
  userId: string,
  videoId: string
): Promise<void> {
  try {
    // Invalidate cache
    metadataCache.invalidate(userId, videoId);

    // Cancel any active download
    await downloadManager.cancelDownload(videoId);

    const videoPath = getVideoStoragePath(userId, videoId);
    const dirInfo = await FileSystem.getInfoAsync(videoPath);

    if (dirInfo.exists) {
      await FileSystem.deleteAsync(videoPath, { idempotent: true });
    }
  } catch (error) {
    console.error("Error deleting download:", error);
    throw error;
  }
}

/**
 * Build CDN URL with signed token for video download
 */
function buildSignedDownloadUrl(
  cdnHostname: string,
  videoId: string,
  resolution: string,
  token: string,
  expires: number
): string {
  // Use the CDN hostname returned from the edge function (library-specific)
  return `https://${cdnHostname}/${videoId}/play_${resolution}p.mp4?token=${token}&expires=${expires}`;
}

/**
 * Download video from Bunny CDN
 */
export async function downloadVideo(
  userId: string,
  videoId: string,
  libraryId: string,
  onProgress?: (progress: DownloadProgress) => void,
  videoData?: DownloadMetadata["videoData"]
): Promise<void> {
  try {
    console.log(`[Download] Starting download for video ${videoId}`);

    // Report starting - defer to next tick to avoid blocking
    if (onProgress) {
      setTimeout(() => {
        onProgress({
          videoId,
          progress: 0,
          status: "downloading",
        });
      }, 0);
    }

    // Create storage directory
    const storagePath = getVideoStoragePath(userId, videoId);
    await ensureDirectoryExists(storagePath);

    // Generate token once (works for all resolutions)
    let pathToken: string;
    let pathExpires: number;
    let cdnHostname: string;
    let tokenExpires = Math.floor(Date.now() / 1000) + 7200;

    // Add logging to token generation
    try {
      console.log(`[Download] Generating token for ${videoId}`);
      const tokenResult = await generateVideoToken(videoId, libraryId, 7200);
      console.log(`[Download] Token generated successfully for ${videoId}`);
      pathToken = tokenResult.token;
      pathExpires = tokenResult.expires;
      cdnHostname = tokenResult.cdnHostname;
      tokenExpires = pathExpires;
    } catch (error) {
      console.error(
        `[Download] Token generation failed for ${videoId}:`,
        error
      );
      throw new Error("Failed to generate download token");
    }

    // Try different resolutions, starting with 720p
    const resolutions = ["720", "480", "360"];
    let downloadSuccess = false;
    let downloadedFilePath = "";
    let fileSize = 0;
    let lastError: Error | null = null;

    // Add logging to resolution attempts
    for (const resolution of resolutions) {
      try {
        console.log(`[Download] Trying ${resolution}p for ${videoId}`);

        // Check if download was cancelled before starting next resolution
        const task = downloadManager.getTask(videoId);
        if (task && task.controller.signal.aborted) {
          throw new Error("Download cancelled");
        }

        // Build the signed download URL
        const downloadUrl = buildSignedDownloadUrl(
          cdnHostname,
          videoId,
          resolution,
          pathToken,
          pathExpires
        );

        // Log the download URL (truncated)
        console.log(
          `[Download] Download URL: ${downloadUrl.substring(0, 100)}...`
        );

        const fileName = `video_${resolution}p.mp4`;
        const cleanStoragePath = storagePath.replace(/\/$/, "");
        const fileUri = `${cleanStoragePath}/${fileName}`;

        // Use DownloadManager to start download (enables cancellation)
        const result = await downloadManager.startDownload(
          videoId,
          downloadUrl,
          fileUri,
          (progressPercent) => {
            // Defer progress update to next event loop tick
            if (onProgress) {
              setTimeout(() => {
                // Check if still downloading (not cancelled)
                const currentTask = downloadManager.getTask(videoId);
                if (currentTask && !currentTask.controller.signal.aborted) {
                  onProgress({
                    videoId,
                    progress: Math.min(95, progressPercent),
                    status: "downloading",
                    bytesDownloaded: 0, // Can be calculated if needed
                    totalBytes: 0,
                  });
                }
              }, 0);
            }
          }
        );

        if (!result) {
          throw new Error(`Download failed (${resolution}p)`);
        }

        // Check if cancelled after download
        const taskAfterDownload = downloadManager.getTask(videoId);
        if (taskAfterDownload && taskAfterDownload.controller.signal.aborted) {
          // Clean up partial download
          try {
            await FileSystem.deleteAsync(fileUri, { idempotent: true });
          } catch {
            // Ignore cleanup errors
          }
          throw new Error("Download cancelled");
        }

        downloadedFilePath = result.uri;

        // Verify file was downloaded and get file size (async, non-blocking)
        const fileInfo = await FileSystem.getInfoAsync(downloadedFilePath);

        if (fileInfo.exists && "size" in fileInfo) {
          fileSize = fileInfo.size || 0;

          if (fileSize > 0) {
            console.log(
              `[Download] Successfully downloaded ${resolution}p for ${videoId}`
            );
            downloadSuccess = true;
            break; // Success, exit loop
          } else {
            throw new Error(`Downloaded file is empty (${resolution}p)`);
          }
        } else {
          throw new Error(`Downloaded file not found (${resolution}p)`);
        }
      } catch (error) {
        console.error(
          `[Download] ${resolution}p failed for ${videoId}:`,
          error
        );

        // Check if error is due to cancellation
        const task = downloadManager.getTask(videoId);
        if (task && task.controller.signal.aborted) {
          throw new Error("Download cancelled");
        }

        lastError = error instanceof Error ? error : new Error(String(error));
        // Try next resolution
        continue;
      }
    }

    // Check if cancelled before reporting success
    const finalTask = downloadManager.getTask(videoId);
    if (finalTask && finalTask.controller.signal.aborted) {
      throw new Error("Download cancelled");
    }

    if (!downloadSuccess) {
      console.error(
        `[Download] All resolutions failed for ${videoId}. Last error:`,
        lastError
      );
      throw (
        lastError ||
        new Error("Failed to download video in any available resolution")
      );
    }

    // Save metadata (defer to avoid blocking)
    setTimeout(async () => {
      try {
        const metadata: DownloadMetadata = {
          videoId,
          userId,
          libraryId,
          downloadedAt: new Date().toISOString(),
          fileSize,
          expiresAt: new Date(tokenExpires * 1000).toISOString(),
          filePath: downloadedFilePath,
          videoData: videoData || undefined,
        };

        await metadataCache.set(userId, videoId, metadata);
      } catch {
        // Silent fail - download was successful
      }
    }, 0);

    // Report completion - defer to next tick
    if (onProgress) {
      setTimeout(() => {
        onProgress({
          videoId,
          progress: 100,
          status: "completed",
          bytesDownloaded: fileSize,
          totalBytes: fileSize,
        });
      }, 0);
    }
  } catch (error) {
    console.error(`[Download] Fatal error for ${videoId}:`, error);
    // Clean up download manager task on error
    downloadManager.cancelDownload(videoId).catch(() => {});

    if (onProgress) {
      setTimeout(() => {
        onProgress({
          videoId,
          progress: 0,
          status: "error",
          error: error instanceof Error ? error.message : "Download failed",
        });
      }, 0);
    }
    throw error;
  }
}

/**
 * Get download status
 */
export async function getDownloadStatus(
  userId: string,
  videoId: string
): Promise<DownloadProgress | null> {
  try {
    const metadata = await getDownloadMetadata(userId, videoId);
    if (!metadata) {
      return null;
    }

    return {
      videoId,
      progress: 100,
      status: "completed",
    };
  } catch (error) {
    console.error("Error getting download status:", error);
    return null;
  }
}
