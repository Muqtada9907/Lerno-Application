import { getThemeColors } from "@/theme";
import * as ScreenOrientation from "expo-screen-orientation";
import { useEffect, useState } from "react";
import { StatusBar, View } from "react-native";
import VideoPlayer from ".";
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

  useEffect(() => {
    const subscription = ScreenOrientation.addOrientationChangeListener(
      (event) => {
        const isLandscape =
          event.orientationInfo.orientation ===
            ScreenOrientation.Orientation.LANDSCAPE_LEFT ||
          event.orientationInfo.orientation ===
            ScreenOrientation.Orientation.LANDSCAPE_RIGHT;

        setIsFullScreen(isLandscape);
        setFullScreen(isLandscape);
      }
    );

    return () => {
      ScreenOrientation.removeOrientationChangeListener(subscription);
    };
  }, []);

  const onFullScreen = async () => {
    const newFullScreenState = !isFullScreen;
    setIsFullScreen(newFullScreenState);
    setFullScreen(newFullScreenState);
    onFullScreenChange?.(newFullScreenState);

    if (newFullScreenState) {
      StatusBar.setBarStyle("light-content", true);
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    } else {
      StatusBar.setBarStyle(
        getThemeColors().text.primary.toLowerCase() === "#ffffff"
          ? "light-content"
          : "dark-content",
        true
      );
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    }
  };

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
        }}
        className={`${isFullScreen ? "h-full" : "w-full"} bg-black relative`}
      >
        <VideoPlayer
          ref={playerRef}
          videoId={videoUrl.split("/")[videoUrl.split("/").length - 1]}
          libraryId={videoUrl.split("/")[videoUrl.split("/").length - 2]}
        />
      </View>
      <VideoControls isFullScreen={isFullScreen} playerRef={playerRef} onFullScreen={onFullScreen} />
    </View>
  );
};

export default VideoPlayerContext;
