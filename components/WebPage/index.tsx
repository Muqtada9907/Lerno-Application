import { getThemeColors } from "@/theme";
import { X } from "lucide-react-native";
import { Modal, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import WebView from "react-native-webview";
import CText from "../CustomTextCom";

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
          <TouchableOpacity
            onPress={() => setVisible(false)}
            className="flex-row items-center m-md rounded-lg p-sm bg-background-secondary"
          >
            <CText className="text-text-primary">خروج</CText>
            <X size={24} color={getThemeColors().text.primary} />
          </TouchableOpacity>
          <CText className="text-text-primary text-base font-semibold">{title}</CText>
        </View>
        <View className="flex-1 h-full w-full">
          <WebView source={{ uri: url }} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
