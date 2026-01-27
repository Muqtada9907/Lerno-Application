# Download System Documentation

## Overview

The download system enables users to download videos from Bunny CDN for offline viewing. The system handles token generation, multi-resolution fallback, progress tracking, state management, and seamless playback of downloaded videos.

---

## Architecture

### Core Components

1. **DownloadManager** (`hooks/services/videoDownloadService.ts`)

   - Centralized download task management
   - Handles cancellation, pause, resume
   - Progress throttling (500ms intervals)
   - Task lifecycle management

2. **MetadataCache** (`hooks/services/videoDownloadService.ts`)

   - In-memory cache for download metadata
   - 30-second TTL for cache entries
   - Reduces file I/O operations
   - Validates actual video files exist

3. **useVideoDownload Hook** (`hooks/functions/useVideoDownload.tsx`)

   - React hook for component-level download management
   - Provides status, progress, and control functions
   - Handles cleanup on unmount

4. **Global State** (`hooks/useStore.js`)

   - Zustand store for download progress tracking
   - `downloadingVideos`: `{ videoId: { progress, status, error? } }`
   - Persisted to AsyncStorage

5. **Secure Storage** (`hooks/services/secureStorage.ts`)

   - File path management
   - Directory structure: `videos/{userId}/{videoId}/`
   - Metadata file: `metadata.json`

6. **Keep Awake** (`hooks/functions/useKeepAwakeForDownloads.tsx`)
   - Prevents device sleep during downloads
   - Activated when downloads are active

---

## Complete Download Flow

### Step 1: User Initiates Download

**Location**: `app/stacks/main-stack/pages/watch/index.tsx`

1. User clicks download button (line ~2107)
2. Bottom sheet opens for quality selection (720p, 480p, 360p)
3. User selects quality and confirms
4. `handleDownloadButtonPress()` is called (line ~1671)
5. `handleDownload()` is invoked (line ~1508)

### Step 2: Pre-Download Validation

**Location**: `app/stacks/main-stack/pages/watch/index.tsx` (lines 1508-1583)

1. **Extract video information**:

   - Parse `videoUrl` or `remoteVideoUrl` to extract `libraryId` and `videoId`
   - Format: `libraryId/videoId`

2. **Check if already downloaded**:

   ```typescript
   const alreadyDownloaded = await isVideoDownloaded(profile.id, videoId);
   ```

   - Uses `metadataCache.get()` to check metadata
   - Validates actual video file exists on disk
   - If downloaded, shows notification and returns

3. **Check if already downloading**:

   - Checks `downloadingVideos` state in store
   - If downloading, shows notification and returns

4. **Skip if local file**:
   - If URL starts with `file://` or contains `/videos/`, skip download

### Step 3: Token Generation

**Location**: `hooks/services/videoDownloadService.ts` (lines 346-398)

1. **Call Supabase Edge Function**:

   ```typescript
   POST / functions / v1 / generate - video - token;
   ```

   - Requires authenticated session
   - Sends: `{ videoId, libraryId, expiresIn: 7200 }`
   - Returns: `{ token, expires, cdnHostname }`

2. **Token Details**:
   - Token expires in 7200 seconds (2 hours)
   - CDN hostname is library-specific
   - Token works for all resolutions

### Step 4: Storage Preparation

**Location**: `hooks/services/videoDownloadService.ts` (lines 544-546)

1. **Create storage directory**:

   ```typescript
   const storagePath = getVideoStoragePath(userId, videoId);
   // Result: {documentDirectory}/videos/{userId}/{videoId}/
   ```

2. **Ensure directory exists**:
   ```typescript
   await ensureDirectoryExists(storagePath);
   ```

### Step 5: Multi-Resolution Download Attempt

**Location**: `hooks/services/videoDownloadService.ts` (lines 564-661)

The system tries resolutions in order: **720p → 480p → 360p**

For each resolution:

1. **Build signed download URL**:

   ```typescript
   const downloadUrl = buildSignedDownloadUrl(
     cdnHostname,
     videoId,
     resolution, // "720", "480", or "360"
     pathToken,
     pathExpires
   );
   // Result: https://{cdnHostname}/{videoId}/play_{resolution}p.mp4?token={token}&expires={expires}
   ```

2. **Check for cancellation**:

   - Before starting, checks if download was cancelled
   - Uses `downloadManager.getTask(videoId)` to check `AbortController` signal

3. **Start download via DownloadManager**:

   ```typescript
   const result = await downloadManager.startDownload(
     videoId,
     downloadUrl,
     fileUri, // {storagePath}/video_{resolution}p.mp4
     onProgress // Progress callback
   );
   ```

4. **Progress tracking**:

   - DownloadManager throttles progress updates to max 2/second (500ms)
   - Progress callback defers updates using `setTimeout(..., 0)`
   - Updates global state: `updateDownloadProgress(videoId, progress, 'downloading')`
   - Updates local state in watch page

5. **Verify download**:
   - After download completes, verifies file exists
   - Checks file size > 0
   - If successful, breaks loop and uses this resolution
   - If fails, tries next resolution

### Step 6: DownloadManager Internal Process

**Location**: `hooks/services/videoDownloadService.ts` (lines 58-150)

1. **Cancel existing download** (if any):

   ```typescript
   await this.cancelDownload(videoId);
   ```

2. **Create AbortController**:

   - Used for cancellation signaling
   - Stored in task object

3. **Create DownloadResumable**:

   ```typescript
   const downloadResumable = FileSystem.createDownloadResumable(
     url,
     filePath,
     {},
     (downloadProgress) => {
       // Progress callback with throttling
     }
   );
   ```

4. **Progress throttling**:

   - Tracks last update time per video
   - Only updates if 500ms have passed since last update
   - Defers callback execution to next event loop tick

5. **Start download**:

   ```typescript
   const result = await downloadResumable.downloadAsync();
   ```

6. **Handle completion**:
   - Checks if cancelled during download
   - If cancelled, deletes partial file
   - Updates task status to "completed"
   - Returns result with file URI

### Step 7: Metadata Storage

**Location**: `hooks/services/videoDownloadService.ts` (lines 676-694)

After successful download:

1. **Create metadata object**:

   ```typescript
   const metadata: DownloadMetadata = {
     videoId,
     userId,
     libraryId,
     downloadedAt: new Date().toISOString(),
     fileSize,
     expiresAt: new Date(tokenExpires * 1000).toISOString(), // Token expiration
     filePath: downloadedFilePath,
     videoData: videoData || undefined, // Full video data from database
   };
   ```

2. **Save to cache and disk**:
   ```typescript
   await metadataCache.set(userId, videoId, metadata);
   ```
   - Updates in-memory cache immediately
   - Writes to disk asynchronously (non-blocking)
   - File path: `{storagePath}/metadata.json`

### Step 8: Completion & Cleanup

**Location**: `hooks/services/videoDownloadService.ts` (lines 696-707)

1. **Report completion**:

   ```typescript
   onProgress({
     videoId,
     progress: 100,
     status: "completed",
     bytesDownloaded: fileSize,
     totalBytes: fileSize,
   });
   ```

2. **Update UI state**:
   - Watch page updates `downloadingState` to "downloaded"
   - Shows success notification
   - Removes from `downloadingVideos` after 2 seconds

---

## Storage Structure

### Directory Layout

```
{documentDirectory}/
  videos/
    {userId}/
      {videoId}/
        video_720p.mp4  (or 480p/360p)
        metadata.json
```

### Metadata File Format

```json
{
  "videoId": "uuid",
  "userId": "uuid",
  "libraryId": "string",
  "downloadedAt": "2026-01-26T10:30:00.000Z",
  "fileSize": 52428800,
  "expiresAt": "2026-01-26T12:30:00.000Z",
  "filePath": "file:///path/to/video_720p.mp4",
  "videoData": {
    "id": "uuid",
    "title": "Video Title",
    "description": "...",
    "views": 100,
    "course": "course-id",
    "chapter": "chapter-id",
    "order": 1,
    "created_at": "2026-01-01T00:00:00.000Z",
    "thumbnail": "https://...",
    "duration": 3600
  }
}
```

### File Path Functions

**Location**: `hooks/services/secureStorage.ts`

- `getVideoStoragePath(userId, videoId)`: Returns storage directory path
- `getMetadataPath(userId, videoId)`: Returns metadata file path
- `ensureDirectoryExists(path)`: Creates directory if it doesn't exist

---

## State Management

### Global State (Zustand)

**Location**: `hooks/useStore.js`

```javascript
downloadingVideos: {
  [videoId]: {
    progress: 0-100,
    status: "downloading" | "completed" | "error" | "paused" | "pending",
    error?: string
  }
}
```

**Actions**:

- `updateDownloadProgress(videoId, progress, status, error?)`: Update progress
- `removeDownloadingVideo(videoId)`: Remove from tracking
- `setDownloadingVideos(downloadingVideos)`: Set entire state

### Local State (Watch Page)

**Location**: `app/stacks/main-stack/pages/watch/index.tsx`

```typescript
const [downloadingState, setDownloadingState] = useState<
  null | "downloaded" | "pending" | number
>(null);
```

- `null`: Not downloaded, not downloading
- `"downloaded"`: Already downloaded
- `"pending"`: Download queued/starting
- `number`: Download progress (0-100)

---

## UI Integration

### Download Button States

**Location**: `app/stacks/main-stack/pages/watch/index.tsx` (lines ~2105-2139)

1. **Not Downloaded**:

   - Shows "تحميل" (Download) text
   - Download icon
   - Opens quality selection bottom sheet

2. **Downloading**:

   - Shows progress percentage
   - Circular progress indicator
   - Clicking shows cancel confirmation

3. **Downloaded**:

   - Shows "تم التنزيل" (Downloaded) text
   - Checkmark icon
   - Clicking shows delete confirmation

4. **Pending**:
   - Shows loading spinner
   - "قيد التنزيل" (Downloading) text

### Downloads Page

**Location**: `app/stacks/main-stack/pages/profile/pages/downloads/index.tsx`

1. **Fetch Downloads**:

   - Calls `getDownloadedVideos(userId)`
   - Loads metadata from cache/disk
   - Fetches missing video data from Supabase (if online)
   - Falls back to stored `videoData` if offline

2. **Display**:

   - Shows total storage used
   - Lists all downloaded videos with thumbnails
   - Shows file size and download date
   - Delete button for each video

3. **Playback**:
   - Clicking video navigates to `WatchPage` with video ID
   - Watch page detects downloaded video and uses local file

---

## Playback from Downloads

### Detection Logic

**Location**: `app/stacks/main-stack/pages/watch/index.tsx` (lines ~1044-1187)

1. **Check if downloaded**:

   ```typescript
   const isDownloaded = await isVideoDownloaded(profile.id, id);
   const localMetadata = await getDownloadMetadata(profile.id, id);
   ```

2. **Set video URL**:

   ```typescript
   if (isDownloaded && localMetadata?.filePath) {
     setVideoUrl(localMetadata.filePath); // Use local file
   } else {
     setVideoUrl(videoUrlData?.url || ""); // Use remote URL
   }
   ```

3. **Fallback to local if DB unavailable**:
   - If video not in database but downloaded locally
   - Uses stored `videoData` from metadata
   - Creates minimal video object if no stored data

### Video Player Integration

**Location**: `components/VideoPlayer/VideoContext.tsx` (lines 31-401)

1. **Detect local file**:

   ```typescript
   const isLocalFile = (url: string): boolean => {
     return (
       url.startsWith("file://") ||
       (url.includes("/videos/") && url.includes(".mp4"))
     );
   };
   ```

2. **Use appropriate player**:

   - **Local file**: Uses `expo-av` `VideoView` with `ExpoVideoAdapter`
   - **Remote URL**: Uses Bunny CDN `VideoPlayer` (WebView-based)

3. **Player selection**:
   ```typescript
   {isLocal ? (
     <VideoView player={localPlayer} ... />
   ) : (
     <VideoPlayer videoId={vidId} libraryId={libId} />
   )}
   ```

---

## Cancellation & Deletion

### Cancellation Flow

**Location**: `hooks/services/videoDownloadService.ts` (lines 152-178)

1. **User cancels**:

   - Watch page shows confirmation dialog
   - Calls `downloadManager.cancelDownload(videoId)`

2. **DownloadManager cancellation**:

   - Aborts `AbortController` signal
   - Pauses `DownloadResumable`
   - Removes task from map
   - Cleans up progress throttle

3. **Cleanup**:
   - Deletes partial download file
   - Removes from global state
   - Updates UI

### Deletion Flow

**Location**: `hooks/services/videoDownloadService.ts` (lines 485-506)

1. **User deletes**:

   - Downloads page or watch page shows confirmation
   - Calls `deleteDownload(userId, videoId)`

2. **Deletion process**:
   - Invalidates metadata cache
   - Cancels any active download
   - Deletes entire video directory (including metadata)
   - Updates UI

---

## Error Handling

### Error Types

1. **Token Generation Failure**:

   - Throws: "Failed to generate download token"
   - User sees error notification

2. **All Resolutions Failed**:

   - Tries 720p, 480p, 360p in order
   - If all fail, throws: "Failed to download video in any available resolution"
   - Last error is preserved and reported

3. **Network Errors**:

   - Handled gracefully in downloads page
   - Falls back to stored metadata if offline
   - Continues with cached data

4. **File Validation Errors**:
   - Checks file exists and size > 0
   - If invalid, tries next resolution
   - If all invalid, reports error

### Error Recovery

- **Partial Downloads**: Automatically cleaned up on cancellation
- **Corrupted Metadata**: Cache invalidated, re-fetched from disk
- **Missing Files**: Metadata removed if file doesn't exist

---

## Performance Optimizations

### 1. Progress Throttling

**Location**: `hooks/services/videoDownloadService.ts` (lines 79-100)

- **Throttle interval**: 500ms (max 2 updates/second)
- **Deferred callbacks**: Uses `setTimeout(..., 0)` to defer to next event loop
- **Prevents**: JavaScript thread blocking, excessive re-renders

### 2. Metadata Caching

**Location**: `hooks/services/videoDownloadService.ts` (lines 227-321)

- **Cache TTL**: 30 seconds
- **In-memory cache**: Reduces file I/O
- **Async disk writes**: Non-blocking metadata saves
- **Validation**: Always validates file exists, not just metadata

### 3. Batch Loading

**Location**: `hooks/services/videoDownloadService.ts` (lines 444-480)

- **Parallel metadata loading**: `Promise.all()` for multiple videos
- **File validation**: Parallel validation checks
- **Efficient filtering**: Filters out invalid downloads

### 4. State Update Batching

- **Deferred updates**: All state updates use `setTimeout(..., 0)`
- **Prevents blocking**: UI remains responsive during downloads
- **Batched notifications**: Progress updates batched in 500ms windows

### 5. Keep Awake Management

**Location**: `hooks/functions/useKeepAwakeForDownloads.tsx`

- **Conditional activation**: Only active when downloads are running
- **Automatic cleanup**: Deactivates when no active downloads
- **Prevents**: Device sleep interrupting downloads

---

## Key Functions Reference

### Download Functions

| Function                | Location                      | Purpose                        |
| ----------------------- | ----------------------------- | ------------------------------ |
| `downloadVideo()`       | `videoDownloadService.ts:525` | Main download function         |
| `generateVideoToken()`  | `videoDownloadService.ts:346` | Get signed token from Supabase |
| `isVideoDownloaded()`   | `videoDownloadService.ts:405` | Check if video is downloaded   |
| `getDownloadMetadata()` | `videoDownloadService.ts:423` | Get download metadata          |
| `getDownloadedVideos()` | `videoDownloadService.ts:433` | Get all downloads for user     |
| `deleteDownload()`      | `videoDownloadService.ts:485` | Delete downloaded video        |

### DownloadManager Methods

| Method             | Purpose                 |
| ------------------ | ----------------------- |
| `startDownload()`  | Start new download task |
| `cancelDownload()` | Cancel active download  |
| `pauseDownload()`  | Pause download          |
| `resumeDownload()` | Resume paused download  |
| `getTask()`        | Get task status         |
| `cleanup()`        | Cancel all downloads    |

### MetadataCache Methods

| Method         | Purpose                      |
| -------------- | ---------------------------- |
| `get()`        | Get metadata (with cache)    |
| `set()`        | Save metadata (cache + disk) |
| `invalidate()` | Clear cache entry            |
| `clear()`      | Clear all cache              |

---

## File Locations Summary

```
hooks/
  services/
    videoDownloadService.ts    # Core download logic, DownloadManager, MetadataCache
    secureStorage.ts           # File path utilities
  functions/
    useVideoDownload.tsx       # React hook for downloads
    useKeepAwakeForDownloads.tsx  # Keep device awake during downloads
  useStore.js                  # Global state management

app/stacks/main-stack/pages/
  watch/index.tsx             # Download initiation, playback detection
  profile/pages/downloads/index.tsx  # Downloads list page

components/VideoPlayer/
  VideoContext.tsx             # Local vs remote player selection
  index.tsx                    # Remote video player (Bunny CDN)
```

---

## Flow Diagram

```
User clicks download
    ↓
Check if already downloaded → Yes → Show "Downloaded"
    ↓ No
Check if downloading → Yes → Show "Downloading"
    ↓ No
Generate token from Supabase Edge Function
    ↓
Create storage directory
    ↓
Try 720p download
    ↓ Failed
Try 480p download
    ↓ Failed
Try 360p download
    ↓ Failed
Show error
    ↓ Success
Save metadata (cache + disk)
    ↓
Update global state
    ↓
Show completion notification
```

---

## Notes

- **Token Expiration**: Download tokens expire in 2 hours, but downloaded files work indefinitely
- **Offline Support**: Downloads page works offline using stored metadata and videoData
- **Resolution Fallback**: Automatically tries lower resolutions if higher ones fail
- **File Validation**: Always validates actual video file exists, not just metadata
- **Background Downloads**: Downloads continue in background (keep-awake prevents sleep)
- **Cancellation**: Partial downloads are automatically cleaned up
- **Storage**: Videos stored in app's document directory (persists across app updates)
