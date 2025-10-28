import { getThemeColors } from "@/theme";
import { X } from "lucide-react-native";
import { Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import WebView from "react-native-webview";

export default function WebPage({
  url,
  visible,
  setVisible,
  title,
}: {
  url: string;
  visible: boolean;
  setVisible: (visible: boolean) => void;
  title: string;
}) {
  return (
    <Modal presentationStyle="pageSheet" animationType="slide" visible={visible} onRequestClose={() => setVisible(false)}>
      <SafeAreaView edges={["top"]} className="flex-1">
        <View className="flex-row-reverse w-full items-center">
          <Pressable
            onPress={() => setVisible(false)}
            className="flex-row items-center m-md rounded-lg p-sm bg-background-secondary"
          >
            <Text className="text-text-primary">خروج</Text>
            <X size={24} color={getThemeColors().text.primary} />
          </Pressable>
          <Text className="text-text-primary text-base font-semibold">{title}</Text>
        </View>
        <View className="flex-1 h-full w-full">
          <WebView source={{ uri: url }} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
