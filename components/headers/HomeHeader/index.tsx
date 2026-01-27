import { Logo, WavingHand } from "@/assets/custom-icons";
import cycle2Gif from "@/assets/custom-icons/wired-flat-2550-logo-tinder-loop-cycle-2.gif";
import cycleGif from "@/assets/custom-icons/wired-flat-2550-logo-tinder-loop-cycle.gif";
import CText from "@/components/CustomTextCom";
import {
  getCurrentStreakLength,
  isLastStreakToday,
} from "@/hooks/functions/streak";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { Bell } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

export default function Header({ guest }: { guest?: boolean }) {
  const { user, streak } = useStore();
  const navigation = useNavigation();
  console.log(user);
  return (
    <RNSafeAreaView edges={["top"]} className="pb-4">
      <View className="flex-row items-center px-8 pt-4 gap-sm">
        <TouchableOpacity
          className="flex-row items-center gap-sm bg-background-secondary rounded-lg p-4 border border-dashed border-primary-500"
          onPress={() => navigation.navigate("Notifications" as never)}>
          <Bell color={getThemeColors().text.primary} size={20} />
        </TouchableOpacity>
        <View className="flex-row items-center gap-sm bg-background-secondary rounded-lg p-sm pr-md border border-dashed border-primary-500">
          <Image
            source={isLastStreakToday(streak) ? cycleGif : cycle2Gif}
            contentFit="cover"
            cachePolicy="memory-disk"
            style={{
              width: 32,
              height: 32,
            }}
          />
          <CText className="text-text-primary font-fsalbert-bold text-lg">
            {getCurrentStreakLength(streak)}
          </CText>
        </View>
        <View className="flex-column items-end ml-auto">
          <CText className="text-text-primary font-fsalbert-bold text-lg">
            الرئيسية
          </CText>
          <View className="flex-row items-center gap-sm">
            <WavingHand color={getThemeColors().primary[800]} size={16} />
            <CText className="text-primary-800">
              اهلا، {user?.user_metadata.display_name || user?.user_metadata.name}
            </CText>
          </View>
        </View>
        <Logo size={36} color={getThemeColors().primary[800]} />
      </View>
    </RNSafeAreaView>
  );
}
