import type { MainStackParamList } from "@/app/stacks/main-stack";
import {
  Back,
  Expand,
  FHD,
  Forward,
  HD,
  Pause,
  Play,
  RotateDevice,
} from "@/assets/custom-icons";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as ScreenOrientation from "expo-screen-orientation";
import {
  Check,
  ChevronLeft,
  Gauge,
  ListVideo,
  Settings,
  Settings2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Dimensions,
  NativeSyntheticEvent,
  NativeTouchEvent,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  SlideOutDown,
  SlideOutLeft,
  SlideOutRight,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VideoInfo, VideoPlayerHandle } from ".";
import CText from "../CustomTextCom";
import Slider from "../Slider";

// Memoized ProgressBar component - only re-renders when specific props change
type ProgressBarProps = {
  currentTime: number;
  duration: number;
  currentTimeFormatted: string;
  durationFormatted: string;
  isPaused: boolean;
  isMuted: boolean;
  progress: number;
  miniQuizSeconds: number[];
  onSeek: (val: number) => void;
  onSeekStart: () => void;
  onSeekEnd: () => void;
  onPlayPause: () => void;
  onToggleMute: () => void;
  onToggleSettings: () => void;
  onToggleList: () => void;
  toggleFullScreen: () => void;
};

const ProgressBar = memo<ProgressBarProps>(
  ({
    currentTime,
    duration,
    currentTimeFormatted,
    durationFormatted,
    isPaused,
    isMuted,
    progress,
    miniQuizSeconds,
    toggleFullScreen,
    onSeek,
    onSeekStart,
    onSeekEnd,
    onPlayPause,
    onToggleMute,
    onToggleSettings,
    onToggleList,
  }) => {
    return (
      <Animated.View
        entering={SlideInDown.duration(300)}
        exiting={SlideOutDown.duration(300)}
      >
        <Slider
          points={miniQuizSeconds.map((second) => ({
            value: second / (duration || 1),
            color: getThemeColors().success,
          }))}
          min={0}
          max={1}
          value={progress}
          onValueChange={onSeek}
          onIsChangingValueChange={(isChanging) => {
            if (isChanging) {
              onSeekStart();
            } else {
              onSeekEnd();
            }
          }}
          className="w-full bg-gray-500 mb-sm"
        />
        <View className="flex-row items-center mt-sm gap-sm">
          <TouchableOpacity
            onPress={onPlayPause}
            className="p-sm rounded-full bg-black/50"
          >
            {isPaused ? (
              <Play size={24} color={getThemeColors().white} />
            ) : (
              <Pause size={24} color={getThemeColors().white} />
            )}
          </TouchableOpacity>
          <CText className="text-white text-sm font-fsalbert-bold">
            {currentTimeFormatted || "0:00"} / {durationFormatted || "0:00"}
          </CText>

          <View className="h-[24px] w-[1px] mx-md bg-gray-500" />

          <TouchableOpacity className="mr-auto" onPress={onToggleMute}>
            {isMuted ? (
              <VolumeX size={24} color={getThemeColors().white} />
            ) : (
              <Volume2 size={24} color={getThemeColors().white} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            className="p-sm rounded-full bg-black/50"
            onPress={onToggleList}
          >
            <ListVideo size={24} color={getThemeColors().white} />
          </TouchableOpacity>
          <TouchableOpacity
            className="p-sm rounded-full bg-black/50"
            onPress={onToggleSettings}
          >
            <Settings size={24} color={getThemeColors().white} />
          </TouchableOpacity>
          <TouchableOpacity
            className="p-sm rounded-full bg-black/50"
            onPress={toggleFullScreen}
          >
            <Expand size={24} color={getThemeColors().white} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  },
  (prev, next) => {
    return (
      prev.currentTime === next.currentTime &&
      prev.isPaused === next.isPaused &&
      prev.isMuted === next.isMuted &&
      prev.progress === next.progress &&
      prev.currentTimeFormatted === next.currentTimeFormatted &&
      prev.durationFormatted === next.durationFormatted
    );
  }
);

ProgressBar.displayName = "ProgressBar";
const VideoControls = ({
  playerRef,
  showControls,
  hideControls,
  chapters,
  videos,
  miniQuiz,
  toggleFullScreen,
  info,
  setInfo,
  controlsVisible,
  videoInfo,
  setZoomScale,
  zoomScale,
  setTranslateY,
  setTranslateX,
  videoMode,
  waitingForOrientation,
  setWaitingForOrientation,
}: {
  playerRef: React.RefObject<VideoPlayerHandle | null>;
  showControls: () => void;
  hideControls: () => void;
  controlsVisible: boolean;
  chapters: any[];
  videos: any[];
  miniQuiz: any[];
  toggleFullScreen: () => void;
  info?: VideoInfo;
  setInfo: (info: VideoInfo) => void;
  videoInfo: any;
  videoMode: "landscape" | "portrait" | "off";
  setZoomScale: (scale: number) => void;
  zoomScale: number;
  setTranslateY: (value: number) => void;
  setTranslateX: (value: number) => void;
  waitingForOrientation: boolean;
  setWaitingForOrientation: (waiting: boolean) => void;
}) => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { profile } = useStore();
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [miniQuizSeconds, setMiniQuizSeconds] = useState<number[]>([]);
  const [miniQuizToShow, setMiniQuizToShow] = useState<any>(null);
  const [miniQuizAnswer, setMiniQuizAnswer] = useState<number | null>(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekingProgress, setSeekingProgress] = useState<number>(0);
  const [settingTab, setSettingTab] = useState<"quality" | "speed" | null>(
    null
  );
  const [listVideosVisible, setListVideosVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const screenWidth = Dimensions.get("window").width;

  const handleDoubleClick = (count: number, location: "left" | "right") => {
    console.log(
      `Double click detected - Count: ${count}, Location: ${location}`
    );
    if (
      !info ||
      info.currentTimeSeconds === undefined ||
      info.durationSeconds === undefined
    )
      return;

    if (location === "left") {
      playerRef.current?.seek(
        (info.currentTimeSeconds - 10) / info.durationSeconds
      );
      setIsSeeking(true);
      setSeekingProgress(seekingProgress - 10);
    } else {
      playerRef.current?.seek(
        (info.currentTimeSeconds + 10) / info.durationSeconds
      );
      setIsSeeking(true);
      setSeekingProgress(seekingProgress + 10);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  };

  // Helper function to check if a character is Arabic
  const isArabicChar = (char: string): boolean => {
    const code = char.charCodeAt(0);
    // Arabic Unicode range: U+0600 to U+06FF
    return code >= 0x0600 && code <= 0x06ff;
  };

  useEffect(() => {
    if (miniQuiz) {
      setMiniQuizSeconds(miniQuiz?.map((item: any) => item.show_at));
    }
  }, [miniQuiz]);

  useEffect(() => {
    setTimeout(() => {
      if (info?.currentTimeSeconds) {
        if (miniQuizSeconds.includes(Math.floor(info?.currentTimeSeconds))) {
          setMiniQuizToShow(
            miniQuiz?.find(
              (item: any) =>
                item.show_at === Math.floor(info?.currentTimeSeconds)
            )
          );
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }
      }
    }, 1000);
  }, [info?.currentTimeSeconds]);

  const animatedOpacityStyle = useAnimatedStyle(() => ({
    opacity: withTiming(info?.isGradientVisible ? 1 : 0, { duration: 300 }),
  }));

  // Memoize handlers to prevent prop changes on child components
  const play = useCallback(() => {
    playerRef.current?.play();
  }, [playerRef]);

  const pause = useCallback(() => {
    playerRef.current?.pause();
  }, [playerRef]);

  const handlePlayPause = useCallback(() => {
    if (info?.paused) {
      play();
      setTimeout(() => {
        hideControls();
      }, 3000);
    } else {
      pause();
    }
  }, [info?.paused, play, pause, hideControls]);

  const handleSeek = useCallback(
    (value: number) => {
      playerRef.current?.seek(value);
    },
    [playerRef]
  );

  const handleSeekStart = useCallback(() => {
    playerRef.current?.pause();
  }, [playerRef]);

  const handleSeekEnd = useCallback(() => {
    playerRef.current?.play();
  }, [playerRef]);

  const handleToggleMute = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    playerRef.current?.setMuted(!info?.muted);
  }, [info?.muted, playerRef]);

  const handleToggleSettings = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSettingsVisible(true);
  }, []);

  const handleToggleList = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setListVideosVisible(true);
  }, []);

  const clampOffset = (value: number) => {
    const limit = 100;
    return Math.max(-limit, Math.min(limit, value));
  };

  const pinchState = useRef({
    active: false,
    initialDistance: 0,
    lastScale: 1,
    currentScale: 1,
    translateX: 0,
    translateY: 0,
    panActive: false,
    lastTouchX: 0,
    lastTouchY: 0,
    didGesture: false,
  });

  const shouldBlockPress = useRef(false);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spamModeRef = useRef(false);
  const spamModeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doubleClickCountRef = useRef(0);
  const lastClickLocationRef = useRef<number | null>(null);

  const getDistance = (touchA: NativeTouchEvent, touchB: NativeTouchEvent) => {
    const dx = touchA.pageX - touchB.pageX;
    const dy = touchA.pageY - touchB.pageY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (event: NativeSyntheticEvent<NativeTouchEvent>) => {
    const { touches } = event.nativeEvent;
    if (touches.length >= 2) {
      const distance = getDistance(touches[0], touches[1]);
      if (distance > 0) {
        pinchState.current.active = true;
        pinchState.current.initialDistance = distance;
        pinchState.current.lastScale = 1;
        pinchState.current.panActive = false;
        pinchState.current.lastTouchX = touches[0].pageX;
        pinchState.current.lastTouchY = touches[0].pageY;
        pinchState.current.didGesture = true;
        shouldBlockPress.current = true;
      }
    }

    if (touches.length === 1 && pinchState.current.currentScale > 1) {
      const touch = touches[0];
      pinchState.current.panActive = false;
      pinchState.current.lastTouchX = touch.pageX;
      pinchState.current.lastTouchY = touch.pageY;
      pinchState.current.didGesture = false;
      shouldBlockPress.current = false;
    } else if (touches.length === 1) {
      shouldBlockPress.current = false;
      pinchState.current.didGesture = false;
    }
  };

  const handleTouchMove = (event: NativeSyntheticEvent<NativeTouchEvent>) => {
    // hideControls();
    const { touches } = event.nativeEvent;
    if (touches.length >= 2 && pinchState.current.active) {
      const distance = getDistance(touches[0], touches[1]);
      if (distance > 0 && pinchState.current.initialDistance > 0) {
        const scale = distance / pinchState.current.initialDistance;
        if (
          Number.isFinite(scale) &&
          Math.abs(scale - pinchState.current.lastScale) >= 0.02
        ) {
          const quantizedScale =
            scale <= 1
              ? 1
              : scale < 1.25
                ? 1.25
                : scale < 1.5
                  ? 1.5
                  : scale < 1.75
                    ? 1.75
                    : 2;

          setZoomScale(scale);

          pinchState.current.currentScale = quantizedScale;
          if (quantizedScale === 1) {
            pinchState.current.translateX = 0;
            pinchState.current.translateY = 0;
            setTranslateX(0);
            setTranslateY(0);
          } else {
            pinchState.current.translateX = clampOffset(
              pinchState.current.translateX
            );
            pinchState.current.translateY = clampOffset(
              pinchState.current.translateY
            );
            setTranslateX(pinchState.current.translateX);
            setTranslateY(pinchState.current.translateY);
          }
          pinchState.current.lastScale = scale;
        }
      }
      pinchState.current.didGesture = true;
      shouldBlockPress.current = true;
    } else if (touches.length < 2 && pinchState.current.active) {
      pinchState.current.active = false;
      pinchState.current.initialDistance = 0;
      pinchState.current.lastScale = 1;
      pinchState.current.panActive = false;
    }

    if (touches.length === 1 && pinchState.current.currentScale > 1) {
      const touch = touches[0];
      const deltaX = touch.pageX - pinchState.current.lastTouchX;
      const deltaY = touch.pageY - pinchState.current.lastTouchY;

      if (!pinchState.current.panActive) {
        if (Math.abs(deltaX) >= 2 || Math.abs(deltaY) >= 2) {
          pinchState.current.panActive = true;
          pinchState.current.didGesture = true;
          shouldBlockPress.current = true;
        } else {
          return;
        }
      }

      pinchState.current.translateX = clampOffset(
        pinchState.current.translateX + deltaX
      );
      pinchState.current.translateY = clampOffset(
        pinchState.current.translateY + deltaY
      );

      setTranslateX(pinchState.current.translateX);
      setTranslateY(pinchState.current.translateY);

      pinchState.current.lastTouchX = touch.pageX;
      pinchState.current.lastTouchY = touch.pageY;
      pinchState.current.didGesture = true;
      shouldBlockPress.current = true;
    }
  };

  const handleTouchEnd = (event: NativeSyntheticEvent<NativeTouchEvent>) => {
    const { touches } = event.nativeEvent;
    if (touches.length < 2 && pinchState.current.active) {
      pinchState.current.active = false;
      pinchState.current.initialDistance = 0;
      pinchState.current.lastScale = 1;
      pinchState.current.panActive = false;
      const scale = pinchState.current.currentScale;
      const quantizedScale =
        scale <= 1
          ? 1
          : scale < 1.25
            ? 1.25
            : scale < 1.5
              ? 1.5
              : scale < 1.75
                ? 1.75
                : 2;

      setZoomScale(quantizedScale);

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    if (touches.length === 0) {
      pinchState.current.panActive = false;
      pinchState.current.lastTouchX = 0;
      pinchState.current.lastTouchY = 0;
      pinchState.current.didGesture = false;
    }
  };

  const animatedZoomScaleStyle = useAnimatedStyle(() => ({
    opacity: withTiming(zoomScale > 1 ? 1 : 0, { duration: 300 }),
  }));

  return (
    <View className="absolute w-full h-full flex-col justify-between">
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            zIndex: 50,
            elevation: 50,
          },
          animatedZoomScaleStyle,
        ]}
      >
        <Pressable
          onPress={() => {
            setTranslateY(0);
            setTranslateX(0);
            setZoomScale(1);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }}
          className="px-md rounded-full bg-white m-lg"
        >
          <CText className="text-black text-sm font-fsalbert-bold">
            {zoomScale.toFixed(2)}x
          </CText>
        </Pressable>
      </Animated.View>
      {settingsVisible && (
        <Pressable
          onPress={() => {
            setSettingsVisible(false);
            setSettingTab(null);
          }}
          className="absolute top-0 left-0 right-0 bottom-0 z-50 overflow-hidden justify-end"
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            elevation: 50,
          }}
        >
          <View className="w-full h-full max-h-[400px] max-w-[400px] p-md mx-auto">
            <Animated.View
              entering={SlideInDown.delay(150)}
              exiting={SlideOutDown.delay(150)}
              className="flex-1 bg-black rounded-lg items-center overflow-hidden"
            >
              <View className="bg-white h-1 w-16 rounded-full my-md" />
              {settingTab === null && (
                <Animated.View
                  entering={SlideInLeft.delay(150)}
                  exiting={SlideOutLeft.delay(150)}
                  className="w-full"
                >
                  <View className="h-[1px] w-full bg-[rgb(255,255,255,0.1)]" />
                  <TouchableOpacity
                    className="flex-row-reverse p-md items-center gap-sm"
                    onPress={() => setSettingTab("quality")}
                  >
                    <Settings2 size={24} color={getThemeColors().white} />
                    <CText className="text-white text-right flex-1 text-sm font-fsalbert-bold">
                      الجودة
                    </CText>
                    <ChevronLeft size={24} color={getThemeColors().white} />
                  </TouchableOpacity>
                  <View className="h-[1px] w-full bg-[rgb(255,255,255,0.1)]" />
                  <TouchableOpacity
                    className="flex-row-reverse p-md items-center gap-sm"
                    onPress={() => setSettingTab("speed")}
                  >
                    <Gauge size={24} color={getThemeColors().white} />
                    <CText className="text-white text-right flex-1 text-sm font-fsalbert-bold">
                      السرعة
                    </CText>
                    <ChevronLeft size={24} color={getThemeColors().white} />
                  </TouchableOpacity>
                </Animated.View>
              )}
              {settingTab === "quality" && (
                <Animated.ScrollView
                  entering={SlideInRight.delay(150)}
                  exiting={SlideOutRight.delay(150)}
                  className="w-full"
                >
                  <TouchableOpacity
                    className="flex-row-reverse p-md items-center gap-sm"
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                      playerRef.current?.setAutoQuality(true);
                    }}
                  >
                    <HD size={24} color={getThemeColors().white} />
                    <CText className="text-white text-right flex-1 text-sm font-fsalbert-bold">
                      تلقائي{" "}
                      {info?.autoQualityEnabled &&
                        ` - ${info?.currentQuality?.height}p`}
                    </CText>
                    {info?.autoQualityEnabled && (
                      <Check size={24} color={getThemeColors().white} />
                    )}
                  </TouchableOpacity>
                  {info?.availableQualities?.map((item, index) => (
                    <TouchableOpacity
                      key={index}
                      className="flex-row-reverse p-md items-center gap-sm"
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        playerRef.current?.setAutoQuality(false);
                        playerRef.current?.setQuality(item.height);
                      }}
                    >
                      {item.height.toString() === "240" ? (
                        <HD size={24} color={getThemeColors().white} />
                      ) : item.height.toString() === "360" ? (
                        <HD size={24} color={getThemeColors().white} />
                      ) : item.height.toString() === "480" ? (
                        <HD size={24} color={getThemeColors().white} />
                      ) : item.height.toString() === "720" ? (
                        <HD size={24} color={getThemeColors().white} />
                      ) : item.height.toString() === "1080" ? (
                        <FHD size={24} color={getThemeColors().white} />
                      ) : (
                        <HD size={24} color={getThemeColors().white} />
                      )}
                      <CText className="text-white text-right flex-1 text-sm font-fsalbert-bold">
                        {item.height.toString() === "240" && "240p - منخفضة"}
                        {item.height.toString() === "360" && "360p - عادية"}
                        {item.height.toString() === "480" && "480p - متوسطة"}
                        {item.height.toString() === "720" && "720p - عالية"}
                        {item.height.toString() === "1080" && "1080p - عالية"}
                        {item.height.toString() === "2160" && "2160p - فائقة"}
                        {item.height.toString() === "4320" && "4320p - فائقة"}
                      </CText>
                      {info?.currentQuality?.height === item.height &&
                        info?.autoQualityEnabled === false && (
                          <Check size={24} color={getThemeColors().white} />
                        )}
                    </TouchableOpacity>
                  ))}
                </Animated.ScrollView>
              )}
              {settingTab === "speed" && (
                <Animated.ScrollView
                  entering={SlideInRight.delay(150)}
                  exiting={SlideOutRight.delay(150)}
                  className="w-full"
                >
                  {info?.availableSpeeds?.map((item, index) => (
                    <TouchableOpacity
                      key={index}
                      className="flex-row-reverse p-md items-center gap-sm"
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        playerRef.current?.setAutoQuality(false);
                        playerRef.current?.setPlaybackRate(item);
                      }}
                    >
                      <Gauge size={24} color={getThemeColors().white} />
                      <CText className="text-white text-right flex-1 text-sm font-fsalbert-bold">
                        {item}x
                      </CText>
                      {info?.currentSpeed === item && (
                        <Check size={24} color={getThemeColors().white} />
                      )}
                    </TouchableOpacity>
                  ))}
                </Animated.ScrollView>
              )}
            </Animated.View>
          </View>
        </Pressable>
      )}
      {info?.isGradientVisible && (
        <Animated.View
          entering={FadeIn.duration(300)}
          exiting={FadeOut.duration(300)}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "100%",
            pointerEvents: "none",
          }}
        >
          <LinearGradient
            colors={["rgba(0, 0, 0, 0.5)", getThemeColors().primary[950]]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0, y: 1 }}
            style={{
              flex: 1,
              opacity: 1,
            }}
          />
        </Animated.View>
      )}
      {isSeeking && (
        <Animated.View
          entering={FadeIn.duration(300)}
          exiting={FadeOut.duration(300)}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "100%",
            pointerEvents: "none",
          }}
        >
          {seekingProgress < 0 && (
            <LinearGradient
              colors={["transparent", "rgba(0 0 0 / 0.5)"]}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{
                flex: 1,
                opacity: 1,
              }}
            />
          )}
          {seekingProgress > 0 && (
            <LinearGradient
              colors={["transparent", "rgba(0, 0, 0, 0.5)"]}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={{
                flex: 1,
                opacity: 1,
              }}
            />
          )}
          <CText className="text-white z-200 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-xl bg-black/50 p-sm rounded-full font-fsalbert-bold">
            {seekingProgress}s
          </CText>
        </Animated.View>
      )}
      <View className="flex-1" />
      {!settingsVisible && (
        <Pressable
          className="absolute inset-0 items-center justify-center"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onStartShouldSetResponder={() => false}
          onMoveShouldSetResponder={() => false}
          onPressIn={(event) => {
            // Track click location
            lastClickLocationRef.current = event.nativeEvent.locationX;
          }}
          onPress={() => {
            if (shouldBlockPress.current) {
              shouldBlockPress.current = false;
              pinchState.current.didGesture = false;
              return;
            }

            const DOUBLE_CLICK_DELAY = 200; // milliseconds
            const SPAM_MODE_TIMEOUT = 500; // milliseconds to stay in spam mode

            const clickLocation = lastClickLocationRef.current ?? 0;
            const isLeftSide = clickLocation < screenWidth / 2;
            const location = isLeftSide ? "left" : "right";

            // If in spam mode, log immediately
            if (spamModeRef.current) {
              doubleClickCountRef.current += 1;
              handleDoubleClick(doubleClickCountRef.current, location);

              // Reset spam mode timeout
              if (spamModeTimeoutRef.current !== null) {
                clearTimeout(spamModeTimeoutRef.current);
              }
              spamModeTimeoutRef.current = setTimeout(() => {
                spamModeRef.current = false;
                spamModeTimeoutRef.current = null;
                doubleClickCountRef.current = 0; // Reset count when spam mode ends
                setIsSeeking(false);
                setSeekingProgress(0);
              }, SPAM_MODE_TIMEOUT);

              return; // Don't trigger show/hide controls in spam mode
            }

            // Clear any pending timeout
            if (clickTimeoutRef.current !== null) {
              doubleClickCountRef.current = 1;
              handleDoubleClick(doubleClickCountRef.current, location);
              clearTimeout(clickTimeoutRef.current);
              clickTimeoutRef.current = null;

              // Enter spam mode
              spamModeRef.current = true;
              if (spamModeTimeoutRef.current !== null) {
                clearTimeout(spamModeTimeoutRef.current);
              }
              spamModeTimeoutRef.current = setTimeout(() => {
                spamModeRef.current = false;
                spamModeTimeoutRef.current = null;
                doubleClickCountRef.current = 0; // Reset count when spam mode ends
                setIsSeeking(false);
                setSeekingProgress(0);
              }, SPAM_MODE_TIMEOUT);

              return; // Don't trigger show/hide controls on double click
            }

            // Set timeout to execute show/hide after delay
            clickTimeoutRef.current = setTimeout(() => {
              clickTimeoutRef.current = null;
              if (controlsVisible) {
                hideControls();
              } else {
                showControls();
              }
            }, DOUBLE_CLICK_DELAY);
          }}
        >
          {info?.isGradientVisible && (
            <Animated.View
              entering={FadeIn.duration(300)}
              exiting={FadeOut.duration(300)}
              className="absolute inset-0 items-center justify-center"
              pointerEvents="box-none"
            >
              <View
                className="flex-row items-center gap-xl"
                onStartShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
              >
                <TouchableOpacity
                  onPress={() => {
                    playerRef.current?.seek(
                      (info?.currentTimeSeconds - 10) / info?.durationSeconds
                    );
                  }}
                  className="p-sm rounded-full"
                >
                  <Back size={36} color="white" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (info?.paused) {
                      play();
                      setTimeout(() => {
                        hideControls();
                      }, 3000);
                    } else {
                      pause();
                    }
                  }}
                  className="rounded-full p-md"
                >
                  {info?.paused ? (
                    <Play size={42} color={getThemeColors().white} />
                  ) : (
                    <Pause size={42} color={getThemeColors().white} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    playerRef.current?.seek(
                      (info?.currentTimeSeconds + 10) / info?.durationSeconds
                    );
                  }}
                  className="p-sm rounded-full"
                >
                  <Forward size={36} color="white" />
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}
        </Pressable>
      )}
      {miniQuizToShow && (
        <Animated.View
          entering={SlideInRight.delay(150)}
          exiting={SlideOutRight.delay(150)}
          style={{
            position: "absolute",
            top: videoMode === "portrait" ? insets.top : 0,
            right: 0,
            paddingRight: insets.right || 16,
          }}
        >
          <View className="mt-md items-end gap-sm">
            <CText
              style={{
                textAlign:
                  miniQuizToShow.title && isArabicChar(miniQuizToShow.title[0])
                    ? "right"
                    : "left",
              }}
              className="text-white text-xl font-fsalbert-bold"
            >
              {miniQuizToShow.title}
            </CText>
            {miniQuizToShow.answers.map((option: string, index: number) => (
              <Animated.View
                entering={SlideInRight.delay(index * 200 + 250).duration(300)}
                exiting={SlideOutRight.delay(index * 200 + 250).duration(300)}
                key={index}
                className="flex-row items-center gap-sm"
              >
                <TouchableOpacity
                  key={index}
                  className="flex-row items-center gap-sm p-sm"
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    setMiniQuizAnswer(index);
                    setTimeout(() => {
                      setMiniQuizToShow(null);
                      setMiniQuizAnswer(null);
                    }, 500);
                  }}
                >
                  <LinearGradient
                    colors={[
                      miniQuizAnswer === index
                        ? miniQuizAnswer === miniQuizToShow.correct_answer
                          ? getThemeColors().success
                          : getThemeColors().error
                        : "rgba(0, 0, 0, 0.5)",
                      "transparent",
                    ]}
                    start={{ x: 1, y: 0 }}
                    end={{ x: 0, y: 0 }}
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      left: 0,
                      bottom: 0,
                      elevation: 100,
                    }}
                  />
                  <CText className="text-white text-lg font-fsalbert-bold">
                    {index + 1} - {option}
                  </CText>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </Animated.View>
      )}
      {videoMode === "portrait" && (
        <TouchableOpacity
          className="p-sm rounded-full bg-white/20 absolute left-1/2 flex-row items-center gap-sm px-md py-sm"
          style={{
            top: "75%",
            transform: [{ translateY: "-50%" }, { translateX: "-50%" }],
          }}
          onPress={async () => {
            setWaitingForOrientation(true);
            await ScreenOrientation.lockAsync(
              ScreenOrientation.OrientationLock.LANDSCAPE
            );
            setTimeout(() => {
              setWaitingForOrientation(false);
            }, 1000);
          }}
        >
          <CText className="text-white text-sm font-fsalbert-bold">
            تدوير الجهاز
          </CText>
          <RotateDevice color={getThemeColors().white} />
        </TouchableOpacity>
      )}
      <Animated.View style={animatedOpacityStyle} className={`p-md`}>
        {listVideosVisible && (
          <Animated.View
            entering={SlideInRight.duration(300)}
            exiting={SlideOutRight.duration(300)}
          >
            <View className="p-sm bg-black rounded-lg flex-row items-center">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="rounded-md flex-1"
              >
                {chapters?.map((chapter, index) => (
                  <View
                    key={index}
                    className="items-center justify-center rounded-md mr-sm flex-row gap-sm"
                  >
                    <CText className="text-white text-sm font-fsalbert-bold">
                      - {chapter.title} -
                    </CText>
                    {videos
                      ?.filter((video) => video.chapter === chapter.id)
                      .map((video, index) => (
                        <TouchableOpacity
                          key={index}
                          onPress={() => {
                            navigation.navigate("WatchPage", {
                              id: String(video.id),
                            });
                          }}
                        >
                          <Image
                            key={index}
                            source={{ uri: video.thumbnail || "" }}
                            cachePolicy="memory-disk"
                            contentFit="cover"
                            style={{
                              height: 64,
                              aspectRatio: 16 / 9,
                              borderRadius: 8,
                            }}
                          />
                          {video.id === videoInfo.id ? (
                            <View className="absolute top-0 right-0 left-0 bottom-0 justify-center items-center bg-black/50">
                              <Pause size={24} color={getThemeColors().white} />
                            </View>
                          ) : (
                            profile?.views?.includes(video.id) && (
                              <View className="absolute top-0 right-0 left-0 bottom-0 justify-center items-center bg-black/50">
                                <Check
                                  size={24}
                                  color={getThemeColors().success}
                                />
                              </View>
                            )
                          )}
                        </TouchableOpacity>
                      ))}
                  </View>
                ))}
              </ScrollView>
              <TouchableOpacity
                className="p-md"
                onPress={() => setListVideosVisible(false)}
              >
                <X size={24} color={getThemeColors().white} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}
        {!listVideosVisible && (
          <ProgressBar
            currentTime={info?.currentTimeSeconds || 0}
            duration={info?.durationSeconds || 1}
            currentTimeFormatted={info?.currentTimeFormatted || "0:00"}
            durationFormatted={info?.durationFormatted || "0:00"}
            isPaused={info?.paused || false}
            isMuted={info?.muted || false}
            progress={info?.progress || 0}
            miniQuizSeconds={miniQuizSeconds}
            onSeek={handleSeek}
            onSeekStart={handleSeekStart}
            onSeekEnd={handleSeekEnd}
            onPlayPause={handlePlayPause}
            onToggleMute={handleToggleMute}
            onToggleSettings={handleToggleSettings}
            onToggleList={handleToggleList}
            toggleFullScreen={toggleFullScreen}
          />
        )}
      </Animated.View>
    </View>
  );
};

export default VideoControls;
