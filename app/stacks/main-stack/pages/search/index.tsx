import Input from "@/components/TextInput";
import { getThemeColors } from "@/theme";
import { SearchIcon } from "lucide-react-native";
import { Keyboard, Text, TouchableWithoutFeedback, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Search() {
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="flex-1">
        <Text className="text-text-primary text-2xl text-right mx-xl mt-lg mb-sm font-bold">
          البحث
        </Text>
        <View className="mx-md">
          <Input
            placeholder="ابحث عن الكورس..."
            rightIcon={
              <SearchIcon size={24} color={getThemeColors().text.primary} />
            }
          />
        </View>
        <View className="flex-row gap-sm m-md">
          <View className="bg-background-secondary flex-1 rounded-lg p-sm">
            <Text className="text-text-primary text-lg">الكل</Text>
          </View>
          <View className="bg-background-secondary flex-1 rounded-lg p-sm">
            <Text className="text-text-primary text-lg">المهارات</Text>
          </View>
          <View className="bg-background-secondary flex-1 rounded-lg p-sm">
            <Text className="text-text-primary text-lg">آكاديمي</Text>
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
