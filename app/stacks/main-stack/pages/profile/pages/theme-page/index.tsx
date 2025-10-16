import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { Slider } from "@miblanchard/react-native-slider";
import * as Haptics from "expo-haptics";
import { Moon, Sun } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function ThemePage() {
  const { theme, setTheme, fontSizePreset, setFontSizePreset } = useStore();
  const [value, setValue] = useState(fontSizePreset ?? 3);

  return (
    <View className="flex-1 p-md items-end">
      <Text className="text-text-primary text-lg font-bold mb-sm">الالوان</Text>
      <View className="flex-row gap-sm bg-background-secondary rounded-lg p-sm">
        <Pressable
          className={`flex-1 flex-row-reverse gap-sm border-2 bg-white p-sm rounded-lg items-center justify-center ${theme === "light" ? "border-success" : "border-gray-200"}`}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTheme("light");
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
        <Pressable
          className={`flex-1 flex-row-reverse gap-sm border-2 bg-black p-sm rounded-lg items-center justify-center ${theme === "dark" ? "border-success" : "border-gray-200"}`}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTheme("dark");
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
