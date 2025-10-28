import { getThemeColors } from "@/theme";
import * as ScreenOrientation from "expo-screen-orientation";
import { useCallback, useEffect, useRef, useState } from "react";
import { StatusBar, View } from "react-native";
import VideoPlayer, { VideoInfo } from ".";
import VideoControls from "./PlayerControls";

type VideoPlayerContextProps = {
  playerRef: React.RefObject<any>;
  videoUrl: string;
  aspectRatio: number;
  setFullScreen: (isFullScreen: boolean) => void;
  onFullScreenChange?: (isFullScreen: boolean) => void;
};

const VideoPlayerContext = ({
  playerRef,
  videoUrl,
  aspectRatio,
  setFullScreen,
  onFullScreenChange,
}: VideoPlayerContextProps) => {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [info, setInfo] = useState<VideoInfo>({} as VideoInfo);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    let isUnmounted = false;

    const fetchInfo = async () => {
      try {
        const vInfo = await playerRef.current?.getVideoInfo();
        if (vInfo && !isUnmounted) {
          // Only log once when speed info becomes available
          if (
            vInfo.currentSpeed !== undefined &&
            info?.currentSpeed === undefined
          ) {
            console.log("PlayerControls: Speed info now available:", {
              currentSpeed: vInfo.currentSpeed,
              availableSpeeds: vInfo.availableSpeeds,
              playbackRate: vInfo.playbackRate,
            });
          }
          setInfo(vInfo);
        }
      } catch {}
    };

    fetchInfo();

    intervalId = setInterval(fetchInfo, 250);

    return () => {
      isUnmounted = true;
      clearInterval(intervalId);
    };
  }, [playerRef, info?.currentSpeed]);

  useEffect(() => {
    const subscription = ScreenOrientation.addOrientationChangeListener(
      (event) => {
        const ori = event.orientationInfo.orientation;
        const isLandscape =
          ori === ScreenOrientation.Orientation.LANDSCAPE_LEFT ||
          ori === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;

        setIsFullScreen(isLandscape);
        setFullScreen(isLandscape);
        onFullScreenChange?.(isLandscape);

        if (isLandscape) {
          StatusBar.setHidden(true);
          StatusBar.setBarStyle("light-content", true);
        } else {
          StatusBar.setHidden(false);
          StatusBar.setBarStyle(
            getThemeColors().text.primary.toLowerCase() === "#ffffff"
              ? "light-content"
              : "dark-content",
            true
          );
        }
      }
    );

    return () => {
      ScreenOrientation.removeOrientationChangeListener(subscription);
    };
  }, [setFullScreen, onFullScreenChange]);

  const togglingRef = useRef(false);

  const onFullScreen = useCallback(async () => {
    if (togglingRef.current) return;
    togglingRef.current = true;

    const goingFull = !isFullScreen;
    try {
      if (goingFull) {
        StatusBar.setHidden(true);
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      } else {
        StatusBar.setHidden(false);
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      }
      // State and bar style updates occur in the orientation listener
    } finally {
      togglingRef.current = false;
    }
  }, [isFullScreen]);

  return (
    <View
      className={
        isFullScreen
          ? "fixed w-full h-full items-center justify-center bg-black z-100"
          : ""
      }
    >
      <View
        style={{
          aspectRatio: aspectRatio,
          shadowColor: info?.dominantColor?.hex,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: isFullScreen ? 0.8 : 0,
          shadowRadius: 100,
          elevation: 5,
        }}
        className={`${isFullScreen ? "h-full" : "w-full"} bg-black relative`}
      >
        <VideoPlayer
          ref={playerRef}
          videoId={videoUrl.split("/")[videoUrl.split("/").length - 1]}
          libraryId={videoUrl.split("/")[videoUrl.split("/").length - 2]}
        />
      </View>
      <VideoControls
        isFullScreen={isFullScreen}
        playerRef={playerRef}
        onFullScreen={onFullScreen}
        info={info}
        setInfo={setInfo as (info: VideoInfo) => void}
      />
    </View>
  );
};

export default VideoPlayerContext;
