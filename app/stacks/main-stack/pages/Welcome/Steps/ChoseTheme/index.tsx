import CText from "@/components/CustomTextCom";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import * as Haptics from "expo-haptics";
import { Check, Moon, Sun } from "lucide-react-native";
import { Pressable, View } from "react-native";

export default function ChoseTheme() {
  const { theme, setTheme } = useStore();

  return (
    <View className="items-center justify-end flex-1">
      <CText className="text-white text-center mx-xl text-2xl font-fsalbert-bold">
        اختر اللون الذي يناسبك
      </CText>
      <CText className="text-gray-300 text-center mx-2xl text-lg font-fsalbert-light">
        يمكنك تغييره لاحقا
      </CText>
      <View className="flex-row my-2xl items-center justify-center mx-md gap-sm">
        <Pressable
          className="items-center justify-center flex-1"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTheme("light");
          }}
        >
          <Sun size={50} color={getThemeColors().white} />
          <View className="items-center justify-center flex-row gap-sm">
            <CText className="text-white text-center text-2xl font-fsalbert-bold">
              اللون الفاتح
            </CText>
            {theme === "light" && (
              <Check size={32} color={getThemeColors().success} />
            )}
          </View>
          <CText className="text-white text-center text-sm">
            خلفية بيضاء ونصوص سوداء تجعل الرؤية اوضح ومعاصرة اكثر
          </CText>
        </Pressable>
        <Pressable
          className="items-center justify-center flex-1"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTheme("dark");
          }}
        >
          <Moon size={50} color={getThemeColors().white} />
          <View className="items-center justify-center flex-row gap-sm">
            <CText className="text-white text-center text-2xl font-fsalbert-bold">
              اللون الداكن
            </CText>
            {theme === "dark" && (
              <Check size={32} color={getThemeColors().success} />
            )}
          </View>
          <CText className="text-white text-center text-sm">
            خلفية سوداء ونصوص بيضاء تجعل الرؤية اوضح ومعاصرة اكثر
          </CText>
        </Pressable>
      </View>
    </View>
  );
}
