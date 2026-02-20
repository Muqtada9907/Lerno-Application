import { getThemeColors } from "@/theme";
import * as NavigationBar from "expo-navigation-bar";
import { usePreventScreenCapture } from "expo-screen-capture";
import * as ScreenOrientation from "expo-screen-orientation";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import VideoPlayer, { VideoInfo, VideoPlayerHandle } from ".";
import VideoControls from "./PlayerControls";

type VideoPlayerContextProps = {
  playerRef: React.RefObject<any>;
  miniQuiz: any;
  videoInfo: VideoInfo;
  videoUrl: string;
  aspectRatio: number;
  chapters: any[];
  videos: any[];
  setGoingFullScreen: (going: boolean) => void;
  GoingFullScreen: boolean;
  isFullScreen: boolean;
  setIsFullScreen: (isFullScreen: boolean) => void;
};

const isLocalFile = (url: string): boolean => {
  if (!url) return false;
  // Check for file:// protocol or downloaded video paths
  return (
    url.startsWith("file://") ||
    (url.includes("/videos/") && url.includes(".mp4"))
  );
};

const VideoPlayerContext = ({
  playerRef,
  miniQuiz,
  videoInfo,
  videoUrl,
  aspectRatio,
  chapters,
  videos,
  GoingFullScreen,
  setGoingFullScreen,
  isFullScreen,
  setIsFullScreen,
}: VideoPlayerContextProps) => {
  usePreventScreenCapture();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [info, setInfo] = useState<VideoInfo>({} as VideoInfo);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zoomScale = useSharedValue<number>(1);
  const [zoomScaleState, setZoomScaleState] = useState(1);
  const translateY = useSharedValue<number>(0);
  const translateX = useSharedValue<number>(0);
  const [videoMode, setVideoMode] = useState<"landscape" | "portrait" | "off">(
    "off"
  );
  const hasLoggedSpeedRef = useRef(false);
  const [waitingForOrientation, setWaitingForOrientation] = useState(false);
  useEffect(() => {
    const subscription = ScreenOrientation.addOrientationChangeListener(
      (event) => {
        if (!isFullScreen) return;

        const orientation = event.orientationInfo.orientation;
        const isLandscape =
          orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT ||
          orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;

        if (waitingForOrientation) {
          setVideoMode("landscape");
          return;
        }
        toggleFullScreen({ dir: isLandscape ? "landscape" : "portrait" });
      }
    );
    return () => subscription.remove();
  }, [isFullScreen, windowHeight, windowWidth, waitingForOrientation]);

  const containerStyle = useAnimatedStyle(() => {
    const targetHeight = isFullScreen
      ? windowHeight
      : windowWidth / aspectRatio;
    const height = withTiming(targetHeight, { duration: 300 });

    return {
      height,
    };
  }, [isFullScreen, windowHeight]);

  const toggleFullScreen = ({
    dir,
  }: {
    dir: "landscape" | "portrait" | "off";
  }) => {
    setGoingFullScreen(true);
    if (dir === "landscape") {
      setIsFullScreen(true);
      setVideoMode("landscape");
      ScreenOrientation.unlockAsync();
    } else if (dir === "portrait") {
      setIsFullScreen(true);
      setVideoMode("portrait");
      ScreenOrientation.unlockAsync();
    } else if (dir === "off") {
      setIsFullScreen(false);
      setVideoMode("off");
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP
      );
    }
    setTimeout(() => setGoingFullScreen(false), 300);
  };

  // Check if this is a local file
  const isLocal = isLocalFile(videoUrl);

  // Create expo-video player for local files
  const localPlayer = useVideoPlayer(isLocal ? videoUrl : null, (player) => {
    if (isLocal && player) {
      player.loop = false;
      player.play();
    }
  });

  // Create adapter ref for expo-video player to work with VideoControls
  const expoVideoAdapterRef = useRef<VideoPlayerHandle | null>(null);

  useEffect(() => {
    if (!isLocal) {
      // For WebView player, use existing playerRef
      return;
    }

    if (!localPlayer) return;

    // Create adapter that implements VideoPlayerHandle interface for expo-video
    expoVideoAdapterRef.current = {
      play: () => {
        localPlayer.play();
      },
      pause: () => {
        localPlayer.pause();
      },
      seek: (seekPercent: number) => {
        const duration = localPlayer.duration;
        if (duration && duration > 0) {
          localPlayer.currentTime = seekPercent * duration;
        }
      },
      getVideoInfo: async () => {
        const duration = localPlayer.duration || 0;
        const currentTime = localPlayer.currentTime || 0;
        const progress = duration > 0 ? currentTime / duration : 0;

        const formatTime = (seconds: number): string => {
          const h = Math.floor(seconds / 3600);
          const m = Math.floor((seconds % 3600) / 60);
          const s = Math.floor(seconds % 60);
          if (h > 0) {
            return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
          }
          return `${m}:${s.toString().padStart(2, "0")}`;
        };

        return {
          currentTimeSeconds: currentTime,
          currentTimeFormatted: formatTime(currentTime),
          durationSeconds: duration,
          durationFormatted: formatTime(duration),
          progress,
          paused: !localPlayer.playing,
          ended: localPlayer.playing === false && currentTime >= duration - 0.1,
          seeking: false,
          volume:
            typeof localPlayer.volume === "number" ? localPlayer.volume : 1,
          muted: localPlayer.muted,
          playbackRate: localPlayer.playbackRate || 1,
          readyState: 4,
          networkState: 2,
          videoWidth: 0, // Width/height not directly available from expo-video player
          videoHeight: 0,
          buffered: [],
          played: [],
          seekable: [{ start: 0, end: duration }],
          textTracks: [],
          currentQuality: undefined,
          availableQualities: [],
          autoQualityEnabled: false,
          currentSpeed: localPlayer.playbackRate || 1,
          availableSpeeds: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
          chapters: [],
        };
      },
      setPlaybackRate: (rate: number) => {
        localPlayer.playbackRate = rate;
      },
      setVolume: (volume: number) => {
        // Clamp volume between 0.0 and 1.0
        const clampedVolume = Math.max(0, Math.min(1, volume));
        localPlayer.volume = clampedVolume;
      },
      setMuted: (muted: boolean) => {
        localPlayer.muted = !!muted;
      },
      setQuality: () => {
        // No-op for local videos (no quality options)
      },
      setAutoQuality: () => {
        // No-op for local videos
      },
      getAvailableQualities: async () => {
        return [];
      },
    };

    // Update playerRef to point to adapter
    if (playerRef) {
      (playerRef as any).current = expoVideoAdapterRef.current;
    }
  }, [isLocal, localPlayer, playerRef]);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    let isUnmounted = false;

    const fetchInfo = async () => {
      try {
        const refToUse = isLocal ? expoVideoAdapterRef : playerRef;
        const vInfo = await refToUse.current?.getVideoInfo();
        console.log("vInfo", vInfo);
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
  }, [playerRef, isLocal]);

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

  const showNavigationBar = useCallback(async () => {
    if (Platform.OS !== "android") return;

    try {
      const colors = getThemeColors();
      const prefersLightButtons =
        colors.text.primary.toLowerCase() === "#ffffff";

      // Run all navigation bar operations in parallel for better performance
      await Promise.all([
        NavigationBar.setBehaviorAsync("inset-swipe"),
        NavigationBar.setPositionAsync("relative"),
        NavigationBar.setVisibilityAsync("visible"),
        NavigationBar.setBackgroundColorAsync(colors.background.primary),
        NavigationBar.setButtonStyleAsync(
          prefersLightButtons ? "light" : "dark"
        ),
      ]);
    } catch (error) {
      console.warn("Failed to show navigation bar", error);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (Platform.OS === "android") {
        showNavigationBar().catch(() => undefined);
      }
    };
  }, [showNavigationBar]);

  const transformStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withSpring(zoomScale.value, { damping: 1000, stiffness: 1000 }),
      },
      {
        translateY: withSpring(translateY.value, {
          damping: 1000,
          stiffness: 1000,
        }),
      },
      {
        translateX: withSpring(translateX.value, {
          damping: 1000,
          stiffness: 1000,
        }),
      },
    ],
  }));

  return (
    <Animated.View
      className="bg-black items-center justify-center overflow-hidden"
      style={[
        containerStyle,
        {
          position: isFullScreen ? "absolute" : "relative",
          top: 0,
          left: 0,
          right: 0,
          zIndex: isFullScreen ? 999 : 1,
          width: "100%",
        },
      ]}
    >
      <Animated.View
        style={[
          transformStyle,
          {
            aspectRatio: aspectRatio,
            width: isFullScreen
              ? windowWidth > windowHeight
                ? "auto"
                : "100%"
              : "100%",
            height: isFullScreen
              ? windowWidth > windowHeight
                ? "100%"
                : "auto"
              : "auto",
          },
        ]}
        className="bg-black relative"
      >
        <Pressable style={[{ flex: 1, width: "100%", height: "100%" }]}>
          {isLocal ? (
            <Pressable
              style={{ flex: 1, width: "100%", height: "100%" }}
              onPress={showControls}
            >
              <VideoView
                player={localPlayer}
                style={{ flex: 1, width: "100%", height: "100%" }}
                contentFit="contain"
                nativeControls={false}
              />
            </Pressable>
          ) : (
            (() => {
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
            })()
          )}
        </Pressable>
      </Animated.View>
      {!GoingFullScreen && (
        <VideoControls
          playerRef={isLocal ? expoVideoAdapterRef : playerRef}
          info={
            info ? { ...info, isGradientVisible: controlsVisible } : undefined
          }
          setInfo={setInfo as (info: VideoInfo) => void}
          showControls={showControls}
          hideControls={hideControls}
          controlsVisible={controlsVisible}
          miniQuiz={miniQuiz}
          chapters={chapters}
          videoMode={videoMode}
          videos={videos}
          videoInfo={videoInfo}
          toggleFullScreen={() =>
            toggleFullScreen({ dir: isFullScreen ? "off" : "portrait" })
          }
          waitingForOrientation={waitingForOrientation}
          setWaitingForOrientation={setWaitingForOrientation}
          setZoomScale={(scale: number) => {
            zoomScale.value = scale;
            setZoomScaleState(scale);
          }}
          zoomScale={zoomScaleState}
          setTranslateY={(value: number) => (translateY.value = value)}
          setTranslateX={(value: number) => (translateX.value = value)}
        />
      )}
    </Animated.View>
  );
};

export default VideoPlayerContext;
