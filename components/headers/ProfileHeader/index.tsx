import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { Bell, ChevronLeftIcon } from "lucide-react-native";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

export default function ProfileHeader() {
  const { profile, user } = useStore();
  const navigation = useNavigation();

  return (
    <RNSafeAreaView
      edges={["top"]}
      className="bg-background-primary flex justify-center pb-md border-b border-background-secondary"
    >
      <View className="mb-md mt-lg mx-lg flex-row-reverse items-center justify-between">
        <Text className="text-text-primary text-right text-2xl font-bold">
          الملف الشخصي
        </Text>
        <Pressable onPress={() => navigation.navigate("Notifications" as never)}>
            <Bell color={getThemeColors().text.primary} size={24} />
        </Pressable>
      </View>
      <TouchableOpacity
        onPress={() => navigation.navigate("EditProfile" as never)}
        className="p-sm mx-md bg-background-secondary rounded-lg"
      >
        <View className="flex-row items-center gap-md">
          <ChevronLeftIcon color={getThemeColors().text.primary} size={24} />
          <View className="flex-column items-end gap-sm ml-auto">
            <Text className="text-text-primary text-lg">
              {user?.user_metadata.display_name}
            </Text>
            {profile?.username && profile.username.length > 0 && (
              <Text className="text-text-secondary text-md">
                {profile.username}@
              </Text>
            )}
          </View>
          <Image
            source={{ uri: profile?.avatar_url }}
            cachePolicy="memory-disk"
            contentFit="cover"
            style={{ width: 64, height: 64, borderRadius: 32 }}
          />
        </View>
      </TouchableOpacity>
    </RNSafeAreaView>
  );
}
