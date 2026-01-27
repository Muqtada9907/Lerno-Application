import CText from "@/components/CustomTextCom";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { Bell, ChevronLeftIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

export default function ProfileHeader() {
  const { profile, user } = useStore();
  const navigation = useNavigation();

  return (
    <RNSafeAreaView
      edges={["top"]}
      className="bg-background-primary flex justify-center pb-md border-b border-background-secondary"
    >
      <View className="mb-md mt-lg mx-md flex-row-reverse items-center justify-between">
        <CText className="text-text-primary text-right text-2xl font-fsalbert-bold">
          الملف الشخصي
        </CText>
        <TouchableOpacity
          className="flex-row items-center gap-sm bg-background-secondary rounded-lg py-sm px-md border border-dashed border-primary-500"
          onPress={() => navigation.navigate("Notifications" as never)}>
          <Bell color={getThemeColors().text.primary} size={20} />
          <CText className="text-text-primary text-right text-lg font-fsalbert-bold">
            الاشعارات
          </CText>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        onPress={() => navigation.navigate("EditProfile" as never)}
        className="p-sm mx-md bg-background-secondary rounded-lg"
      >
        <View className="flex-row items-center gap-md">
          <ChevronLeftIcon color={getThemeColors().text.primary} size={24} />
          <View className="flex-column items-end flex-1">
            <CText className="text-text-primary text-md">
              {user?.user_metadata.display_name || user?.user_metadata.name}
            </CText>
            {profile?.username && profile.username.length > 0 && (
              <CText className="text-text-secondary text-sm">
                {profile.username}@
              </CText>
            )}
          </View>
          <Image source={{ uri: profile?.avatar_url }}
            style={{ width: 56, height: 56, borderRadius: 28 }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        </View>
      </TouchableOpacity>
    </RNSafeAreaView>
  );
}
