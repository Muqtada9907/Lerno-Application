import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { Slider } from "@miblanchard/react-native-slider";
import * as Haptics from "expo-haptics";
import { Moon, Sun } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

export default function ThemePage() {
  const { theme, setTheme, fontSizePreset, setFontSizePreset } = useStore();
  const darkBlobRadius = useSharedValue(0);
  const lightBlobRadius = useSharedValue(0);
  const lightBlobOpacity = useSharedValue(1);
  const darkBlobOpacity = useSharedValue(1);
  const [value, setValue] = useState(fontSizePreset ?? 3);

  const config = {
    duration: 1000,
    easing: Easing.bezier(0.5, 0.1, 0, 1),
  };

  const lightBlobStyle = useAnimatedStyle(() => {
    return {
      position: "absolute",
      top: -50,
      left: 0,
      zIndex: 10,
      width: withTiming(lightBlobRadius.value, config),
      height: withTiming(lightBlobRadius.value, config),
      opacity: withTiming(lightBlobOpacity.value * 4, config),
      pointerEvents: "none",
    };
  });

  const darkBlobStyle = useAnimatedStyle(() => {
    return {
      position: "absolute",
      top: -50,
      right: 0,
      zIndex: 10,
      width: withTiming(darkBlobRadius.value, config),
      height: withTiming(darkBlobRadius.value, config),
      opacity: withTiming(darkBlobOpacity.value * 4, config),
      pointerEvents: "none",
    };
  });

  return (
    <View className="flex-1 p-sm items-end">
      <Text className="text-text-primary text-lg font-bold mb-sm">الالوان</Text>
      <View className="flex-row gap-sm bg-background-secondary rounded-lg p-sm">
        <Animated.View style={lightBlobStyle}>
          <View
            style={{
              left: "50%",
              transform: [{ translateX: "-80%" }, { translateY: "-10%" }],
            }}
            className="w-full h-full absolute top-50 left-50 bg-white rounded-full"
          />
        </Animated.View>
        <Pressable
          className={`flex-1 flex-row-reverse gap-sm border-2 bg-white p-sm rounded-lg items-center justify-center ${theme === "light" ? "border-success" : "border-gray-200"}`}
          onPress={() => {
            lightBlobRadius.value = 1000;
            lightBlobOpacity.value = 0;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTimeout(() => {
              setTheme("light");
            }, 400);
          }}
        >
          <View className="p-sm">
            <Sun size={24} color={getThemeColors().black} />
          </View>
          <View className="flex-1 items-end">
            <Text className="text-black text-lg font-bold">فاتح</Text>
            <Text className="text-black text-base">نص اساسي</Text>
            <Text className="text-gray-500 text-sm">نص ثانوي</Text>
          </View>
        </Pressable>
        <Animated.View style={darkBlobStyle}>
          <View
            style={{
              left: "50%",
              transform: [{ translateX: "-20%" }, { translateY: "-10%" }],
            }}
            className="w-full h-full absolute top-50 left-50 bg-black rounded-full"
          />
        </Animated.View>
        <Pressable
          className={`flex-1 flex-row-reverse gap-sm border-2 bg-black p-sm rounded-lg items-center justify-center ${theme === "dark" ? "border-success" : "border-gray-200"}`}
          onPress={() => {
            darkBlobRadius.value = 1000;
            darkBlobOpacity.value = 0;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTimeout(() => {
              setTheme("dark");
            }, 400);
          }}
        >
          <View className="p-sm">
            <Moon size={24} color={getThemeColors().white} />
          </View>
          <View className="flex-1 items-end">
            <Text className="text-white text-lg font-bold">داكن</Text>
            <Text className="text-white text-base">نص اساسي</Text>
            <Text className="text-gray-500 text-sm">نص ثانوي</Text>
          </View>
        </Pressable>
      </View>
      <Text className="text-text-primary text-lg font-bold mb-sm mt-lg">
        حجم الخط
      </Text>
      <View style={{ width: "100%", height: 40 }}>
        <Slider
          value={value}
          minimumValue={1}
          maximumValue={5}
          step={1}
          onValueChange={(value) => setValue(value[0])}
          onSlidingComplete={(finalValue) => {
            const idx = Array.isArray(finalValue) ? finalValue[0] : finalValue;
            if (idx !== fontSizePreset) {
              setFontSizePreset(idx);
            }
          }}
          thumbStyle={{backgroundColor: getThemeColors().text.primary}}
          trackStyle={{backgroundColor: getThemeColors().text.primary}}
          minimumTrackTintColor={getThemeColors().text.primary}
          maximumTrackTintColor={getThemeColors().text.primary}
          thumbTintColor={getThemeColors().text.primary}
        />
        <View className="flex-row gap-sm items-center justify-between bg-background-secondary rounded-lg p-sm">
          <Text className="text-text-primary text-center text-[12px]">Aa</Text>
          <Text className="text-text-primary text-center text-[14px]">Aa</Text>
          <Text className="text-text-primary text-center text-[16px]">Aa</Text>
          <Text className="text-text-primary text-center text-[18px]">Aa</Text>
          <Text className="text-text-primary text-center text-[20px]">Aa</Text>
        </View>
      </View>
    </View>
  );
}
