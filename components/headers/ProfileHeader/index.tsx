import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { ChevronLeftIcon } from "lucide-react-native";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

export default function ProfileHeader() {
    const { profile, user } = useStore();
    const navigation = useNavigation();
    return (
        <RNSafeAreaView edges={["top"]} className="bg-background-primary flex justify-center pb-sm">
            <TouchableOpacity
                onPress={() => navigation.navigate("EditProfile" as never)}
            >
                <View className="flex-row items-center px-sm gap-md">
                    <ChevronLeftIcon color={getThemeColors().text.primary} size={24} />
                    <View className="flex-column items-end gap-sm ml-auto">
                        <Text className="text-text-primary text-lg">
                            {user?.user_metadata.display_name}
                        </Text>
                        <Text className="text-text-secondary text-md">
                            {profile?.username}@
                        </Text>
                    </View>
                    <Image
                        source={{ uri: profile?.avatar_url }}
                        className="w-16 h-16 rounded-full bg-gray-100"
                    />
                </View>
            </TouchableOpacity>
        </RNSafeAreaView>
    );
}
