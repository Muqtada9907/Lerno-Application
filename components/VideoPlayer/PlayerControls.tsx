import { Back, Cog, Expand, Forward, Pause, Play } from "@/assets/custom-icons";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronLeft, Gauge, Proportions, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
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
  SlideInRight,
  SlideOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { VideoInfo, VideoPlayerHandle } from ".";
import Button from "../Button";
import CText from "../CustomTextCom";
import Slider from "../Slider";
const VideoControls = ({
  playerRef,
  onFullScreen,
  showControls,
  hideControls,
  isFullScreen,
  info,
  setInfo,
  controlsVisible,
  videoInfo,
  setZoomScale,
  zoomScale,
  setTranslateY,
  setTranslateX,
}: {
  playerRef: React.RefObject<VideoPlayerHandle | null>;
  onFullScreen: () => void;
  showControls: () => void;
  hideControls: () => void;
  controlsVisible: boolean;
  isFullScreen?: boolean;
  info?: VideoInfo;
  setInfo: (info: VideoInfo) => void;
  videoInfo: any;
  setZoomScale: (scale: number) => void;
  zoomScale: number;
  setTranslateY: (value: number) => void;
  setTranslateX: (value: number) => void;
}) => {
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [settingTab, setSettingTab] = useState<"quality" | "speed" | null>(
    null
  );

  const renderSettingTab = () => {
    switch (settingTab) {
      case null:
        return (
          <View className="gap-sm" style={{
            elevation: 100,
          }}>
            <TouchableOpacity
              onPress={() => setSettingTab("quality")}
              className="p-sm rounded-lg bg-background-secondary flex-row gap-sm items-center"
            >
              <ChevronLeft size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary text-sm font-fsalbert-bold">
                {info?.currentQuality?.height.toString()}
              </CText>
              <CText className="text-text-primary flex-1 text-right text-sm font-fsalbert-bold">
                الجودة
              </CText>
              <Proportions size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSettingTab("speed")}
              className="p-sm bg-background-secondary rounded-lg flex-row gap-sm items-center"
            >
              <ChevronLeft size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary text-sm font-fsalbert-bold">
                {info?.currentSpeed.toString()}
              </CText>
              <CText className="text-text-primary flex-1 text-right text-sm font-fsalbert-bold">
                السرعة
              </CText>
              <Gauge size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>
          </View>
        );
      case "quality":
        return (
          <View className="flex-row flex-wrap justify-between">
            <View className="w-[48%] mb-sm">
              <Button
                title="auto"
                onPress={() => {
                  playerRef.current?.setAutoQuality(true);
                }}
                color={
                  info?.autoQualityEnabled
                    ? getThemeColors().gray[500]
                    : "transparent"
                }
                className="rounded-md"
                contentColor={getThemeColors().white}
                textClassName="text-white text-sm font-fsalbert-bold"
              />
            </View>
            {info?.availableQualities?.map((item, index) => (
              <View key={index} className="w-[48%] mb-sm">
                <Button
                  key={index}
                  title={item.height.toString()}
                  onPress={() => {
                    playerRef.current?.setAutoQuality(false);
                    playerRef.current?.setQuality(item.height);
                  }}
                  color={
                    info?.currentQuality?.height === item.height
                      ? info.autoQualityEnabled
                        ? getThemeColors().gray[700]
                        : getThemeColors().gray[500]
                      : "transparent"
                  }
                  className="rounded-md"
                  contentColor={getThemeColors().white}
                  textClassName="text-white text-sm font-fsalbert-bold"
                />
              </View>
            ))}
          </View>
        );
      case "speed":
        return (
          <View className="flex-row flex-wrap justify-between">
            {info?.availableSpeeds?.map((item, index) => (
              <View key={index} className="w-[48%] mb-sm">
                <Button
                  key={index}
                  title={item.toString()}
                  onPress={() => {
                    playerRef.current?.setAutoQuality(false);
                    playerRef.current?.setPlaybackRate(item);
                  }}
                  size="small"
                  color={
                    info?.currentSpeed === item
                      ? getThemeColors().gray[700]
                      : "transparent"
                  }
                  className="rounded-md"
                  contentColor={getThemeColors().white}
                  textClassName="text-white text-sm font-fsalbert-bold"
                />
              </View>
            ))}
          </View>
        );
    }
  };

  const paddingValue = useSharedValue(0);

  const heightValue = useSharedValue(2);

  const animatedPaddingStyle = useAnimatedStyle(() => ({
    paddingLeft: paddingValue.value,
    paddingRight: paddingValue.value,
    paddingTop: paddingValue.value,
    paddingBottom: paddingValue.value,
  }));

  const animatedHeightStyle = useAnimatedStyle(() => ({
    height: heightValue.value,
  }));

  const play = () => {
    playerRef.current?.play();
  };

  const pause = () => {
    playerRef.current?.pause();
  };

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

    if (
      touches.length === 1 &&
      isFullScreen &&
      pinchState.current.currentScale > 1
    ) {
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

          if (isFullScreen) {
            setZoomScale(scale);
          } else {
            onFullScreen();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }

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

    if (
      touches.length === 1 &&
      isFullScreen &&
      pinchState.current.currentScale > 1
    ) {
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

      // hideControls();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    if (touches.length === 0) {
      pinchState.current.panActive = false;
      pinchState.current.lastTouchX = 0;
      pinchState.current.lastTouchY = 0;
      pinchState.current.didGesture = false;
    }
  };

  useEffect(() => {
    const shouldHavePadding = isFullScreen && info?.isGradientVisible;
    const targetPadding = shouldHavePadding ? 42 : 0;

    const targetHeight = info?.isGradientVisible ? 8 : 2;

    paddingValue.value = withTiming(targetPadding, {
      duration: 300,
    });

    heightValue.value = withTiming(targetHeight, {
      duration: 300,
    });
  }, [isFullScreen, info?.isGradientVisible, paddingValue, heightValue]);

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
        <Animated.View
          entering={FadeIn.duration(150)}
          exiting={FadeOut.duration(150)}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            zIndex: 50,
            elevation: 50,
          }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
        >
          <View className="p-md px-3xl w-full h-full">
            <View className="flex-row items-center gap-sm w-full justify-end mb-sm">
              {settingTab !== null ? (
                <TouchableOpacity onPress={() => setSettingTab(null)}>
                  <ChevronLeft size={24} color={getThemeColors().white} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => setSettingsVisible(false)}>
                  <X size={24} color={getThemeColors().white} />
                </TouchableOpacity>
              )}
              <CText className="text-white text-right text-sm font-fsalbert flex-1">
                الاعدادات
              </CText>
              <Cog size={24} color={getThemeColors().white} />
            </View>
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ paddingBottom: 16 }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
              scrollEventThrottle={16}
            >
              <Animated.View
                key={settingTab ?? "root"}
                entering={(settingTab ? SlideInRight : FadeIn).duration(180)}
                exiting={(settingTab ? SlideOutLeft : FadeOut).duration(120)}
              >
                {renderSettingTab()}
              </Animated.View>
            </ScrollView>
          </View>
        </Animated.View>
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
          <CText
            className={`text-white text-right font-fsalbert-bold ${isFullScreen ? "mx-2xl my-lg text-2xl" : "mx-md text-xl"}`}
          >
            {videoInfo?.title}
          </CText>
        </Animated.View>
      )}
      <View className="flex-1" />
      <Pressable
        className="absolute inset-0 items-center justify-center"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onStartShouldSetResponder={() => false}
        onMoveShouldSetResponder={() => false}
        onPress={() => {
          if (shouldBlockPress.current) {
            shouldBlockPress.current = false;
            pinchState.current.didGesture = false;
            return;
          }
          if (controlsVisible) {
            hideControls();
          } else {
            showControls();
          }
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
      <Animated.View style={animatedPaddingStyle}>
        {info?.isGradientVisible && (
          <Animated.View
            entering={FadeIn.duration(300)}
            exiting={FadeOut.duration(300)}
            className="flex-row items-center"
          >
            <View className="flex-row items-center flex-1">
              <CText className="text-white mx-sm text-sm flex-1 font-fsalbert-bold">
                {info?.currentTimeFormatted || "0:00"} /{" "}
                {info?.durationFormatted || "0:00"}
              </CText>
            </View>

            <TouchableOpacity
              onPress={() => setSettingsVisible(!settingsVisible)}
              className="flex-row bg-white rounded-full pr-xs pl-sm items-center gap-sm"
            >
              <CText className="text-text-dark text-sm font-fsalbert-bold">
                {info?.currentQuality?.height?.toString() || "auto"}
              </CText>
              <View className="w-1 h-1 bg-text-dark rounded-full" />
              <CText className="text-text-dark text-sm font-fsalbert-bold">
                {info?.currentSpeed?.toString() || "1"}x
              </CText>
              <Cog size={20} color="black" />
            </TouchableOpacity>
            <TouchableOpacity onPress={onFullScreen} className="p-sm">
              <Expand size={24} color="white" />
            </TouchableOpacity>
          </Animated.View>
        )}
        <Animated.View style={animatedHeightStyle}>
          <Slider
            min={0}
            max={1}
            value={info?.progress || 0}
            onValueChange={(value) => {
              playerRef.current?.seek(value);
            }}
            onIsChangingValueChange={(isChanging) => {
              if (isChanging) {
                playerRef.current?.pause();
              } else {
                playerRef.current?.play();
              }
            }}
            className={
              isFullScreen && info?.isGradientVisible
                ? "rounded h-full overflow-hidden"
                : "h-full"
            }
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
};

export default VideoControls;
