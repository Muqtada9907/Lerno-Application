import { Cog, Expand, Pause, Play } from "@/assets/custom-icons";
import { getThemeColors } from "@/theme";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { VideoInfo, VideoPlayerHandle } from ".";
import Button from "../Button";
import Slider from "../Slider";

const VideoControls = ({
  playerRef,
  onFullScreen,
  isFullScreen,
}: {
  playerRef: React.RefObject<VideoPlayerHandle | null>;
  onFullScreen: () => void;
  isFullScreen?: boolean;
}) => {
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [heights, setHeights] = useState<number[] | undefined>();

  const play = () => {
    playerRef.current?.play();
  };

  const pause = () => {
    playerRef.current?.pause();
  };

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    let isUnmounted = false;

    const fetchInfo = async () => {
      try {
        const vInfo = await playerRef.current?.getVideoInfo();
        if (vInfo && !isUnmounted) setInfo(vInfo);
        if (!heights) {
          const qualities = await playerRef.current?.getAvailableQualities?.();
          setHeights(qualities?.map((q: any) => q.height));
        }
      } catch {}
    };

    fetchInfo();

    intervalId = setInterval(fetchInfo, 100);

    return () => {
      isUnmounted = true;
      clearInterval(intervalId);
    };
  }, [playerRef]);

  return (
    <View className="absolute w-full h-full flex-col justify-between">
      <View className="flex-1 items-center justify-center"></View>
      <LinearGradient
        colors={["transparent", getThemeColors().black]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 0, y: 1 }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 200,
          pointerEvents: "none",
          opacity: info?.isGradientVisible ? 0.5 : 0,
        }}
      />
      <Pressable
        onPress={() => {
          if (info?.paused) {
            play();
          } else {
            pause();
          }
        }}
        className="absolute left-1/2 top-1/2 bg-primary-800 rounded-full p-md"
        style={{
          transform: "translate(-50%, -50%)",
          opacity: info?.isGradientVisible ? 1 : 0,
          pointerEvents: info?.isGradientVisible ? "auto" : "none",
        }}
      >
        {info?.paused ? (
          <Play size={24} color={getThemeColors().white} />
        ) : (
          <Pause size={24} color={getThemeColors().white} />
        )}
      </Pressable>
      <View className={isFullScreen && info?.isGradientVisible ? "p-lg" : ""}>
        <View
          className="flex-row items-center"
          style={{
            opacity: info?.isGradientVisible ? 1 : 0,
            pointerEvents: info?.isGradientVisible ? "auto" : "none",
          }}
        >
          <Text className="text-white m-sm text-sm flex-1">
            {info?.currentTimeFormatted || "0:00"} /{" "}
            {info?.durationFormatted || "0:00"}
          </Text>
          <View className="relative">
            <Pressable
              onPress={() => setSettingsVisible(!settingsVisible)}
              className="p-sm"
            >
              <Cog size={24} color="white" />
            </Pressable>
            {settingsVisible && (
              <View
                className="bg-background-primary absolute rounded-lg w-[100px] top-0 left-full"
                style={{
                  transform: "translate(-100%, -100%)",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 4,
                  elevation: 5,
                }}
              >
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
                />
                {heights?.map((item, index) => (
                  <Button
                    key={index}
                    title={item.toString()}
                    onPress={() => {
                      playerRef.current?.setAutoQuality(false);
                      playerRef.current?.setQuality(item);
                    }}
                    size="small"
                    color={
                      info?.currentQuality?.height === item
                        ? info.autoQualityEnabled
                          ? getThemeColors().background.secondary
                          : getThemeColors().gray[300]
                        : "transparent"
                    }
                  />
                ))}
              </View>
            )}
          </View>
          <Pressable onPress={onFullScreen} className="p-sm">
            <Expand size={24} color="white" />
          </Pressable>
        </View>
        <Slider
          min={0}
          max={1}
          value={info?.progress || 0}
          onValueChange={(value) => playerRef.current?.seek(value)}
          className={
            isFullScreen && info?.isGradientVisible
              ? "rounded overflow-hidden"
              : info?.isGradientVisible
                ? "h-2"
                : "h-[2px]"
          }
        />
      </View>
    </View>
  );
};

export default VideoControls;
