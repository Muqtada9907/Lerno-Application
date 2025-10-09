import { Logo, WavingHand } from "@/assets/custom-icons";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

export default function Header({ guest }: { guest?: boolean }) {
  const { user, setType, type } = useStore();
  return (
    <RNSafeAreaView edges={["top"]} className="bg-background-primary pb-4">
      <View className="flex-row items-center px-8 pt-4 gap-sm">
        <Text className="bg-secondary rounded-full px-md py-xs text-text-dark text-xl" onPress={() => setType(type === "أكاديمي" ? "مهارات" : "أكاديمي")}>
          {type}
        </Text>
        <View className="flex-column items-end ml-auto gap-sm">
          <Text className="text-text-primary text-xl">
            الرئيسية
          </Text>
          <View className="flex-row items-center gap-sm">
          <WavingHand color={getThemeColors().primary[800]} size={16} />
          <Text className="text-primary-800 text-sm">
            اهلا، {!guest ? user?.user_metadata.display_name : "المضيف"}
          </Text>
          </View>
        </View>
        <Logo size={36} color={getThemeColors().primary[800]} />
      </View>
    </RNSafeAreaView>
  );
}
