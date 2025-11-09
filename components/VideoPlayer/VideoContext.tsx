import { getThemeColors } from "@/theme";
import * as NavigationBar from "expo-navigation-bar";
import { usePreventScreenCapture } from "expo-screen-capture";
import * as ScreenOrientation from "expo-screen-orientation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Platform, StatusBar, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import VideoPlayer, { VideoInfo } from ".";
import VideoControls from "./PlayerControls";

type VideoPlayerContextProps = {
  playerRef: React.RefObject<any>;
  videoInfo: VideoInfo;
  videoUrl: string;
  aspectRatio: number;
  setFullScreen: (isFullScreen: boolean) => void;
  onFullScreenChange?: (isFullScreen: boolean) => void;
};

const VideoPlayerContext = ({
  playerRef,
  videoInfo,
  videoUrl,
  aspectRatio,
  setFullScreen,
  onFullScreenChange,
}: VideoPlayerContextProps) => {
  usePreventScreenCapture();
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [info, setInfo] = useState<VideoInfo>({} as VideoInfo);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zoomScale = useSharedValue<number>(1);
  const [zoomScaleState, setZoomScaleState] = useState(1);
  const translateY = useSharedValue<number>(0);
  const translateX = useSharedValue<number>(0);
  const fadeOpacity = useSharedValue<number>(0);
  const fullscreeningRef = useRef(false);
  const hasLoggedSpeedRef = useRef(false);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    let isUnmounted = false;

    const fetchInfo = async () => {
      try {
        const vInfo = await playerRef.current?.getVideoInfo();
        if (vInfo && !isUnmounted) {
          if (vInfo.currentSpeed !== undefined && !hasLoggedSpeedRef.current) {
            hasLoggedSpeedRef.current = true;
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
  }, [playerRef]);

  const showControls = useCallback(() => {
    setControlsVisible(true);

    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }

    if (info && !info.paused && !info.ended) {
      hideTimeoutRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3000);
    }
  }, [info]);

  const hideControls = useCallback(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    setControlsVisible(false);
  }, []);

  const hideNavigationBar = useCallback(async () => {
    if (Platform.OS !== "android") return;

    try {
      await NavigationBar.setBehaviorAsync("overlay-swipe");
      await NavigationBar.setPositionAsync("absolute");
      await NavigationBar.setVisibilityAsync("hidden");
      await NavigationBar.setBackgroundColorAsync("transparent");
      await NavigationBar.setButtonStyleAsync("light");
    } catch (error) {
      console.warn("Failed to hide navigation bar", error);
    }
  }, []);

  const showNavigationBar = useCallback(async () => {
    if (Platform.OS !== "android") return;

    try {
      const colors = getThemeColors();
      const prefersLightButtons =
        colors.text.primary.toLowerCase() === "#ffffff";

      await NavigationBar.setBehaviorAsync("inset-swipe");
      await NavigationBar.setPositionAsync("relative");
      await NavigationBar.setVisibilityAsync("visible");
      await NavigationBar.setBackgroundColorAsync(colors.background.primary);
      await NavigationBar.setButtonStyleAsync(
        prefersLightButtons ? "light" : "dark"
      );
    } catch (error) {
      console.warn("Failed to show navigation bar", error);
    }
  }, []);

  useEffect(() => {
    const subscription = ScreenOrientation.addOrientationChangeListener(
      async (event) => {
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
          await hideNavigationBar();
        } else {
          StatusBar.setHidden(false);
          StatusBar.setBarStyle(
            getThemeColors().text.primary.toLowerCase() === "#ffffff"
              ? "light-content"
              : "dark-content",
            true
          );
          await showNavigationBar();
        }

        if (fullscreeningRef.current) {
          fullscreeningRef.current = false;
        }
      }
    );

    return () => {
      ScreenOrientation.removeOrientationChangeListener(subscription);
    };
  }, [setFullScreen, onFullScreenChange, hideNavigationBar, showNavigationBar]);

  const togglingRef = useRef(false);

  const onFullScreen = useCallback(async () => {
    if (togglingRef.current) return;
    togglingRef.current = true;

    const goingFull = !isFullScreen;
    try {
      fullscreeningRef.current = true;
      if (goingFull) {
        StatusBar.setHidden(true);
        await hideNavigationBar();
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.LANDSCAPE
        );
      } else {
        StatusBar.setHidden(false);
        await showNavigationBar();
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP
        );
      }
    } finally {
      togglingRef.current = false;
    }
  }, [hideNavigationBar, isFullScreen, showNavigationBar]);

  useEffect(() => {
    const onHardwareBackPress = () => {
      if (isFullScreen) {
        onFullScreen();
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onHardwareBackPress
    );

    return () => subscription.remove();
  }, [isFullScreen, onFullScreen]);

  useEffect(() => {
    return () => {
      if (Platform.OS === "android") {
        showNavigationBar().catch(() => undefined);
      }
    };
  }, [showNavigationBar]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withSpring(isFullScreen ? zoomScale.value : 1, {
          damping: 75,
          stiffness: 1000,
        }),
      },
      {
        translateY: withSpring(isFullScreen ? translateY.value : 0, {
          damping: 100,
          stiffness: 1000,
        }),
      },
      {
        translateX: withSpring(isFullScreen ? translateX.value : 0, {
          damping: 100,
          stiffness: 1000,
        }),
      },
    ],
    opacity: fadeOpacity.value,
  }));

  useEffect(() => {
    fadeOpacity.value = 0;
    fadeOpacity.value = withTiming(1, { duration: 250 });
  }, [fadeOpacity, videoUrl]);

  return (
    <View
      className={
        isFullScreen
          ? "fixed w-full h-full items-center justify-center bg-black z-100"
          : ""
      }
    >
      <Animated.View
        style={[
          {
            aspectRatio: aspectRatio,
            shadowColor: info?.dominantColor?.hex,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: isFullScreen ? 0.8 : 0,
            shadowRadius: 100,
            elevation: 5,
          },
          animatedStyle,
        ]}
        className={`${isFullScreen ? "max-lg:h-full md:w-auto lg:h-auto lg:w-full" : "w-full"} bg-black relative`}
      >
        {(() => {
          const parts = (videoUrl || "").split("/").filter(Boolean);
          const libId = parts.length >= 2 ? parts[parts.length - 2] : null;
          const vidId = parts.length >= 1 ? parts[parts.length - 1] : null;
          const valid =
            typeof libId === "string" &&
            typeof vidId === "string" &&
            libId.length > 0 &&
            vidId.length > 0;
          if (!valid) {
            return <View style={{ flex: 1 }} />;
          }
          return (
            <VideoPlayer
              ref={playerRef}
              videoId={vidId as string}
              libraryId={libId as string}
            />
          );
        })()}
      </Animated.View>
      <VideoControls
        isFullScreen={isFullScreen}
        playerRef={playerRef}
        onFullScreen={onFullScreen}
        info={
          info ? { ...info, isGradientVisible: controlsVisible } : undefined
        }
        setInfo={setInfo as (info: VideoInfo) => void}
        showControls={showControls}
        hideControls={hideControls}
        controlsVisible={controlsVisible}
        videoInfo={videoInfo}
        setZoomScale={(scale: number) => {
          zoomScale.value = scale;
          setZoomScaleState(scale);
        }}
        zoomScale={zoomScaleState}
        setTranslateY={(value: number) => (translateY.value = value)}
        setTranslateX={(value: number) => (translateX.value = value)}
      />
    </View>
  );
};

export default VideoPlayerContext;
