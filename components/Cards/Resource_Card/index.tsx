import { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import { getThemeColors } from "@/theme";
import { NavigationProp } from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useNavigation } from "expo-router";
import { ChevronLeft, Copy, FileText, Link } from "lucide-react-native";
import { Linking, TouchableOpacity, View } from "react-native";

export interface Resource {
  id: string;
  video_id: string;
  course_id: string;
  title: string;
  type: string;
  resource_url: string;
  download_url: string;
  created_at: string;
}

const ResourceCard = ({
  resource,
  onPress,
  className,
}: {
  resource: Resource;
  onPress?: () => void;
  className?: string;
}) => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { notify } = useNotify();
  return (
    <TouchableOpacity
      onPress={() => {
        if (onPress) {
          onPress();
          return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (resource.type === "pdf") {
          navigation.navigate("PDFReader", { resource_id: resource.id });
        } else {
          Linking.openURL(resource.resource_url);
        }
      }}
      className={`flex-row-reverse items-center gap-md bg-background-secondary p-sm rounded-lg ${className}`}
    >
      <View
        className={`p-md rounded-md ${resource.type === "pdf" ? "bg-background-tertiary" : "bg-secondary"}`}
      >
        {resource.type === "pdf" && (
          <FileText color={getThemeColors().error} size={24} />
        )}
        {resource.type === "link" && (
          <Link color={getThemeColors().black} size={24} />
        )}
      </View>
      <View className="flex-1 items-end">
        <CText className="text-text-primary font-fsalbert-bold">
          {resource.type === "pdf" ? "ملف PDF" : resource.title}
        </CText>
        <CText className="text-text-secondary font-fsalbert">
          {resource.type === "pdf" ? resource.title : resource.resource_url}
        </CText>
      </View>
      {resource.type === "link" && (
        <TouchableOpacity
          className="p-sm rounded-md bg-background-primary"
          onPress={async () => {
            await Clipboard.setStringAsync(resource.resource_url);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            notify({
              id: Date.now(),
              title: "تم نسخ الرابط",
              type: "success",
            });
          }}
        >
          <Copy size={16} color={getThemeColors().text.primary} />
        </TouchableOpacity>
      )}
      <ChevronLeft color={getThemeColors().text.primary} size={24} />
    </TouchableOpacity>
  );
};

export default ResourceCard;
