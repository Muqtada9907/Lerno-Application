import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { Moon, Sun } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

export default function ThemePage() {
  const { theme, setTheme, fontSizePreset, setFontSizePreset } = useStore();

  const handleFontSizePreset = (preset: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setFontSizePreset(preset);
  };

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
      <View className="flex-row gap-sm items-center justify-between bg-background-secondary rounded-lg p-sm">
        <Pressable onPress={() => handleFontSizePreset(1)} className={`flex-1 p-md rounded-lg ${fontSizePreset === 1 ? "bg-secondary" : ""}`}>
          <Text className="text-text-primary text-center text-[12px]">Aa</Text>
        </Pressable>
        <Pressable onPress={() => handleFontSizePreset(2)} className={`flex-1 p-md rounded-lg ${fontSizePreset === 2 ? "bg-secondary" : ""}`}>
          <Text className="text-text-primary text-center text-[14px]">Aa</Text>
        </Pressable>
        <Pressable onPress={() => handleFontSizePreset(3)} className={`flex-1 p-md rounded-lg ${fontSizePreset === 3 ? "bg-secondary" : ""}`}>
          <Text className="text-text-primary text-center text-[16px]">Aa</Text>
        </Pressable>
        <Pressable onPress={() => handleFontSizePreset(4)} className={`flex-1 p-md rounded-lg ${fontSizePreset === 4 ? "bg-secondary" : ""}`}>
          <Text className="text-text-primary text-center text-[18px]">Aa</Text>
        </Pressable>
        <Pressable onPress={() => handleFontSizePreset(5)} className={`flex-1 p-md rounded-lg ${fontSizePreset === 5 ? "bg-secondary" : ""}`}>
          <Text className="text-text-primary text-center text-[20px]">Aa</Text>
        </Pressable>
      </View>
    </View>
  );
}
