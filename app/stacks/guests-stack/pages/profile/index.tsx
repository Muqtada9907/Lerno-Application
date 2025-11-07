import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { router } from "expo-router";
import { HatGlasses, LogInIcon } from "lucide-react-native";
import { View } from "react-native";

export default function Profile() {
  return (
    <View className="flex-1 items-center justify-center gap-md">
        <HatGlasses color={getThemeColors().text.primary} size={100} />
      <CText className="text-text-primary text-2xl font-fsalbert-bold">
        قم بتسجيل الدخول
      </CText>
      <CText className="text-text-secondary w-2/3 text-center text-sm">
        انت مسجل كمضيف، للاستفادة من جميع الميزات قم بتسجيل الدخول مجانا
      </CText>
      <Button
        title="تسجيل الدخول"
        onPress={() => {
          useStore.setState({ isGuest: false });
          router.replace("/stacks/auth-stack", { });
        }}
        contentColor={getThemeColors().white}
        color={getThemeColors().primary[800]}
        rightIcon={<LogInIcon size={24} color={getThemeColors().white} />}
      />
    </View>
  );
}
