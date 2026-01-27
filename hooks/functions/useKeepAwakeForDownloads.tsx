import { activateKeepAwake, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect } from "react";
import { useStore } from "../useStore";

const KEEP_AWAKE_TAG = "video-downloads";

/**
 * Hook to keep the device awake while videos are downloading in the background.
 * Monitors the downloadingVideos state and activates/deactivates keep-awake accordingly.
 */
export function useKeepAwakeForDownloads() {
  const downloadingVideos = useStore((state) => state.downloadingVideos);

  useEffect(() => {
    // Check if there are any active downloads
    const hasActiveDownloads = Object.values(downloadingVideos).some(
      (download) =>
        download.status === "downloading" || download.status === "pending"
    );

    if (hasActiveDownloads) {
      // Activate keep-awake when downloads are active
      activateKeepAwake(KEEP_AWAKE_TAG);
    } else {
      // Deactivate keep-awake when no active downloads
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    }

    // Cleanup: deactivate keep-awake when component unmounts
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, [downloadingVideos]);
}
