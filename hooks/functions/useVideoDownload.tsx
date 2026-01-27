import { useCallback, useEffect, useState } from "react";
import { downloadManager, metadataCache } from "../services/videoDownloadService";
import {
  deleteDownload,
  generateVideoToken,
  getVideoStoragePath,
  ensureDirectoryExists,
  DownloadMetadata,
} from "../services/videoDownloadService";
import { useStore } from "../useStore";
import * as FileSystem from "expo-file-system/legacy";

function buildSignedDownloadUrl(
  cdnHostname: string,
  videoId: string,
  resolution: string,
  token: string,
  expires: number,
): string {
  return `https://${cdnHostname}/${videoId}/play_${resolution}p.mp4?token=${token}&expires=${expires}`;
}

// ============================================
// IMPROVED DOWNLOAD HOOK
// ============================================

export function useVideoDownload(videoId: string, libraryId: string) {
  const { profile, updateDownloadProgress, removeDownloadingVideo } = useStore();
  const [status, setStatus] = useState<'idle' | 'downloading' | 'paused' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      downloadManager.cancelDownload(videoId);
    };
  }, [videoId]);
  
  const startDownload = useCallback(async (videoData?: any) => {
    if (!profile?.id) {
      setError('User not authenticated');
      return;
    }
    
    try {
      setStatus('downloading');
      setProgress(0);
      setError(null);
      
      // Check if already downloaded
      const existing = await metadataCache.get(profile.id, videoId);
      if (existing) {
        setStatus('completed');
        setProgress(100);
        return;
      }
      
      // Generate token
      const { token, expires, cdnHostname } = await generateVideoToken(
        videoId,
        libraryId,
        7200
      );
      
      // Try resolutions
      const resolutions = ['720', '480', '360'];
      let downloadSuccess = false;
      
      for (const resolution of resolutions) {
        try {
          const downloadUrl = buildSignedDownloadUrl(
            cdnHostname,
            videoId,
            resolution,
            token,
            expires
          );
          
          const storagePath = getVideoStoragePath(profile.id, videoId);
          await ensureDirectoryExists(storagePath);
          
          const fileName = `video_${resolution}p.mp4`;
          const fileUri = `${storagePath.replace(/\/$/, "")}/${fileName}`;
          
          // Start download with manager (progress is already throttled)
          const result = await downloadManager.startDownload(
            videoId,
            downloadUrl,
            fileUri,
            (prog) => {
              // Defer state updates to next tick
              setTimeout(() => {
                setProgress(prog);
                updateDownloadProgress(videoId, prog, 'downloading');
              }, 0);
            }
          );
          
          if (result) {
            // Get file size asynchronously
            const fileSize = result.uri ? (await FileSystem.getInfoAsync(result.uri)).size : 0;
            
            // Save metadata with cache (non-blocking)
            const metadata: DownloadMetadata = {
              videoId,
              userId: profile.id,
              libraryId,
              downloadedAt: new Date().toISOString(),
              fileSize,
              expiresAt: new Date(expires * 1000).toISOString(),
              filePath: result.uri,
              videoData,
            };
            
            // Don't await metadata save - let it happen in background
            metadataCache.set(profile.id, videoId, metadata).catch(() => {});
            
            // Update state (defer to next tick)
            setTimeout(() => {
              setStatus('completed');
              setProgress(100);
            }, 0);
            
            downloadSuccess = true;
            
            // Remove from global state after delay
            setTimeout(() => removeDownloadingVideo(videoId), 1000);
            break;
          }
        } catch (resError) {
          // Try next resolution silently
          continue;
        }
      }
      
      if (!downloadSuccess) {
        throw new Error('All resolutions failed');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Download failed';
      setError(message);
      setStatus('error');
      updateDownloadProgress(videoId, 0, 'error', message);
    }
  }, [profile?.id, videoId, libraryId, updateDownloadProgress, removeDownloadingVideo]);
  
  const cancelDownload = useCallback(async () => {
    const cancelled = await downloadManager.cancelDownload(videoId);
    if (cancelled) {
      setStatus('idle');
      setProgress(0);
      removeDownloadingVideo(videoId);
      
      // Delete partial download
      if (profile?.id) {
        await deleteDownload(profile.id, videoId).catch(() => {});
      }
    }
  }, [videoId, profile?.id, removeDownloadingVideo]);
  
  const pauseDownload = useCallback(async () => {
    const paused = await downloadManager.pauseDownload(videoId);
    if (paused) {
      setStatus('paused');
    }
  }, [videoId]);
  
  const resumeDownload = useCallback(async () => {
    const resumed = await downloadManager.resumeDownload(videoId);
    if (resumed) {
      setStatus('downloading');
    }
  }, [videoId]);
  
  return {
    status,
    progress,
    error,
    startDownload,
    cancelDownload,
    pauseDownload,
    resumeDownload,
  };
}
