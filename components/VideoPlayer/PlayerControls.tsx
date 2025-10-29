import { Back, Cog, Expand, Forward, Pause, Play } from "@/assets/custom-icons";
import { getThemeColors } from "@/theme";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronLeft, Gauge, Proportions } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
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
  isFullScreen,
  info,
  setInfo,
}: {
  playerRef: React.RefObject<VideoPlayerHandle | null>;
  onFullScreen: () => void;
  isFullScreen?: boolean;
  info?: VideoInfo;
  setInfo: (info: VideoInfo) => void;
}) => {
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [settingTab, setSettingTab] = useState<"quality" | "speed" | null>(null);

  const renderSettingTab = () => {
    switch (settingTab) {
      case null:
        return (
          <View className="gap-sm">
            <TouchableOpacity
              onPress={() => setSettingTab("quality")}
              className="p-sm rounded-lg bg-background-secondary flex-row gap-sm items-center"
            >
              <ChevronLeft size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary flex-1 text-right text-sm font-bold">الجودة</CText>
              <Proportions size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSettingTab("speed")}
              className="p-sm bg-background-secondary rounded-lg flex-row gap-sm items-center"
            >
              <ChevronLeft size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary flex-1 text-right text-sm font-bold">السرعة</CText>
              <Gauge size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>
          </View>
        );
      case "quality":
        return (
          <>
          <Button
            title="auto"
            onPress={() => {
              playerRef.current?.setAutoQuality(true);
            }}
            size="small"
            color={
              info?.autoQualityEnabled
                ? getThemeColors().gray[300]
                : "transparent"
            }
            className="rounded-none"
          />
          {info?.availableQualities?.map((item, index) => (
            <Button
              key={index}
              title={item.height.toString()}
              onPress={() => {
                playerRef.current?.setAutoQuality(false);
                playerRef.current?.setQuality(item.height);
              }}
              size="small"
              color={
                info?.currentQuality?.height === item.height
                  ? info.autoQualityEnabled
                    ? getThemeColors().background.secondary
                    : getThemeColors().gray[300]
                  : "transparent"
              }
              className="rounded-none"
            />
          ))}
        </>
        );
      case "speed":
        return (
          <>
          {info?.availableSpeeds?.map((item, index) => (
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
                  ? getThemeColors().background.secondary
                  : "transparent"
              }
              className="rounded-none"
            />
          ))}
        </>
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

  return (
    <View className="absolute w-full h-full flex-col justify-between">
      <View className="flex-1 items-center justify-center"></View>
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
            colors={["transparent", getThemeColors().black]}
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
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
          }}
        >
          <View className="flex-row items-center gap-xl">
            <TouchableOpacity
              onPress={() => {
                playerRef.current?.seek(
                  (info?.currentTimeSeconds - 10) / info?.durationSeconds
                );
              }}
              className="p-sm bg-[rgba(72,64,163,0.8)] rounded-full"
            >
              <Back size={24} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (info?.paused) {
                  play();
                } else {
                  pause();
                }
              }}
              className="rounded-full p-md"
              style={{
                backgroundColor: "rgba(72,64,163,0.8)",
              }}
            >
              {info?.paused ? (
                <Play size={24} color={getThemeColors().white} />
              ) : (
                <Pause size={24} color={getThemeColors().white} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                playerRef.current?.seek(
                  (info?.currentTimeSeconds + 10) / info?.durationSeconds
                );
              }}
              className="p-sm bg-[rgba(72,64,163,0.8)] rounded-full"
            >
              <Forward size={24} color="white" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
      <Animated.View style={animatedPaddingStyle}>
        {info?.isGradientVisible && (
          <Animated.View
            entering={FadeIn.duration(300)}
            exiting={FadeOut.duration(300)}
            className="flex-row items-center"
          >
            <View className="flex-row items-center flex-1">
              <CText className="text-white m-sm text-sm flex-1">
                {info?.currentTimeFormatted || "0:00"} /{" "}
                {info?.durationFormatted || "0:00"}
              </CText>
            </View>

            <View className="relative">
              <TouchableOpacity
                onPress={() => setSettingsVisible(!settingsVisible)}
                className="p-sm"
              >
                <Cog size={24} color="white" />
              </TouchableOpacity>
              {settingsVisible && (
                <View className="absolute top-0 left-full w-[150px] max-h-[150px] p-sm bg-background-primary rounded-lg"
                  style={{
                    shadowColor: "#000",
                    transform: "translate(-100%, -100%)",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 4,
                    elevation: 5,
                  }}
                >
                  <ScrollView>
                  <View className="flex-row items-center gap-sm w-full justify-end mb-sm">
                    {settingTab !== null && (
                      <TouchableOpacity onPress={() => setSettingTab(null)}>
                        <ChevronLeft size={24} color={getThemeColors().text.primary} />
                      </TouchableOpacity>
                    )}
                    <CText className="text-text-primary text-right text-sm font-bold flex-1">الاعدادات</CText>
                    <Cog size={24} color={getThemeColors().text.primary} />
                  </View>
                  {renderSettingTab()}
                  </ScrollView>
                </View>
              )}
            </View>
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
