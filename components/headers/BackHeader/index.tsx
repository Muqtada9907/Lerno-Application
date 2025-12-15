import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { ChevronRight } from "lucide-react-native";
import { Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function BackHeader({ title }: { title: string }) {
  const navigation = useNavigation();
  
  return (
    <SafeAreaView
      edges={["top"]}
      className="bg-background-primary flex-row justify-end items-end"
    >
      <TouchableOpacity
        className="flex-row gap-sm p-sm"
        onPress={() => navigation.goBack()}
      >
        <Text className="text-text-primary text-xl font-fsalbert-bold leading-10">
          {title}
        </Text>
        <ChevronRight size={24} color={getThemeColors().text.primary} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

export default BackHeader;
