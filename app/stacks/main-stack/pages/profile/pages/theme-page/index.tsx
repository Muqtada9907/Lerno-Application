import CText from "@/components/CustomTextCom";
import Switch from "@/components/Switch";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { Moon, Sun } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

export default function ThemePage() {
  const {
    theme,
    setTheme,
    fontSizePreset,
    setFontSizePreset,
    winterTheme,
    setWinterTheme,
  } = useStore();

  const handleFontSizePreset = (preset: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setFontSizePreset(preset);
  };

  return (
    <View className="flex-1 p-md items-end">
      <CText className="text-text-primary text-lg font-fsalbert-bold mb-sm">
        الالوان
      </CText>
      <View className="flex-row gap-sm bg-background-secondary rounded-lg p-sm">
        <TouchableOpacity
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
            <CText className="text-black text-lg font-fsalbert-bold">
              فاتح
            </CText>
            <CText className="text-black text-base">نص اساسي</CText>
            <CText className="text-gray-500 text-sm">نص ثانوي</CText>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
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
            <CText className="text-white text-lg font-fsalbert-bold">
              داكن
            </CText>
            <CText className="text-white text-base">نص اساسي</CText>
            <CText className="text-gray-500 text-sm">نص ثانوي</CText>
          </View>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        className="flex-row items-center justify-between mt-lg"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          setWinterTheme(!winterTheme);
        }}
      >
        <Switch isActive={winterTheme} switchToActive={() => {}} />
        <CText className="text-text-primary text-lg flex-1 text-right font-fsalbert-bold">
          الثيم الشتوي
        </CText>
      </TouchableOpacity>

      <CText className="text-text-primary text-lg font-fsalbert-bold mb-sm mt-lg">
        حجم الخط
      </CText>
      <View className="flex-row gap-sm items-center justify-between bg-background-secondary rounded-lg p-sm">
        <TouchableOpacity
          onPress={() => handleFontSizePreset(1)}
          className={`flex-1 p-md rounded-lg ${fontSizePreset === 1 ? "bg-secondary" : ""}`}
        >
          <CText className="text-text-primary text-center text-[12px]">
            Aa
          </CText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleFontSizePreset(2)}
          className={`flex-1 p-md rounded-lg ${fontSizePreset === 2 ? "bg-secondary" : ""}`}
        >
          <CText className="text-text-primary text-center text-[14px]">
            Aa
          </CText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleFontSizePreset(3)}
          className={`flex-1 p-md rounded-lg ${fontSizePreset === 3 ? "bg-secondary" : ""}`}
        >
          <CText className="text-text-primary text-center text-[16px]">
            Aa
          </CText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleFontSizePreset(4)}
          className={`flex-1 p-md rounded-lg ${fontSizePreset === 4 ? "bg-secondary" : ""}`}
        >
          <CText className="text-text-primary text-center text-[18px]">
            Aa
          </CText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleFontSizePreset(5)}
          className={`flex-1 p-md rounded-lg ${fontSizePreset === 5 ? "bg-secondary" : ""}`}
        >
          <CText className="text-text-primary text-center text-[20px]">
            Aa
          </CText>
        </TouchableOpacity>
      </View>
    </View>
  );
}
