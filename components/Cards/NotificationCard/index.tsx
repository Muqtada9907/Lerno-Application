import { MainStackParamList } from "@/app/stacks/main-stack";
import { Notification } from "@/app/stacks/main-stack/pages/notifications";
import { Play } from "@/assets/custom-icons";
import WebPage from "@/components/WebPage";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { Bell, Book, Check, Megaphone, MessageCircleReply, TriangleAlert } from "lucide-react-native";
import { useEffect, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import CText from "../../CustomTextCom";

const getRelativeTime = (dateString: string | undefined): string | undefined => {
  if (!dateString) return undefined;
  
  const now = new Date();
  const date = new Date(dateString);
  const diffInMs = now.getTime() - date.getTime();
  
  const seconds = Math.floor(diffInMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);

  if (seconds < 60) return "منذ لحظات";
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  if (days < 7) return `منذ ${days} يوم`;
  if (weeks < 4) return `منذ ${weeks} أسبوع`;
  if (months < 12) return `منذ ${months} شهر`;
  return `منذ ${Math.floor(days / 365)} سنة`;
};

const parseRedirect = (redirectUrl: string | null | undefined) => {
  if (!redirectUrl) return null;
  if (redirectUrl.includes(">")) {
    const [location, parameter] = redirectUrl.split(">");
    return { location, parameter };
  }
  return { location: "link", parameter: redirectUrl };
};

export default function NotificationCard({ notification, longPress, isSelected }: { notification: Notification, longPress: () => void, isSelected: boolean }) {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [isClicked, setIsClicked] = useState(notification.clicked);
  const [webPageVisible, setWebPageVisible] = useState(false);
  const [webPageUrl, setWebPageUrl] = useState("");

  const handleRedirect = () => {
    const redirect = parseRedirect(notification.redirect_url);
    if (!redirect) return;

    const { location, parameter } = redirect;

    if (location === "course") {
      navigation.navigate("CoursePage", { id: parameter });
    } else if (location === "watch") {
      navigation.navigate("WatchPage", { id: parameter });
    } else if (location === "link" || !location) {
      setWebPageUrl(parameter || notification.redirect_url || "");
      setWebPageVisible(true);
    }
  };

  const handlePress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isSelected) {
      longPress();
      return;
    }
    setIsClicked(true);
    try {
      const { data, error } = await supabase.from("OneSignal_notifications").update({ clicked: true }).eq("id", notification.id);
      if (error) {
        console.error(error);
      }
      if (data) {
        console.log("notification updated", data);
      }
    }
    catch (error) {
      console.error(error);
    }
    handleRedirect();
  }

  useEffect(() => {
    setIsClicked(notification.clicked);
  }, [notification.clicked]);

  return (
    <TouchableOpacity
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        console.log("notification pressed", notification);
        handlePress();
      }}
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        longPress();
      }}
      className="bg-background-secondary relative p-sm rounded-lg"
    >
      <View className="flex-row-reverse items-center gap-md">
        <View
          className="p-md bg-background-tertiary rounded-full"
          style={{
            backgroundColor: isSelected ? getThemeColors().success : getThemeColors().background.tertiary,
          }}
        >
          {!isSelected && notification.notification_type === "warning" && (
            <TriangleAlert size={24} color={getThemeColors().warning} />
          )}
          {!isSelected && notification.notification_type === "public_announcement" && (
            <Bell size={24} color={"orange"} />
          )}
          {!isSelected && notification.notification_type === "ad_notify" && (
            <Megaphone size={24} color={"blue"} />
          )}
          {!isSelected && notification.notification_type === "comment_reply_notify" && (
            <MessageCircleReply size={24} color={getThemeColors().primary[500]} />
          )}
          {!isSelected && notification.notification_type === "new_video_notify" && (
            <Play size={24} color={getThemeColors().primary[500]} />
          )}
          {!isSelected && notification.notification_type === "course_notify" && (
            <Book size={24} color={getThemeColors().primary[500]} />
          )}
          {isSelected && (
            <Check size={24} color={getThemeColors().white} />
          )}
        </View>
        <View className="flex-1 items-end">
          <View className="flex-row-reverse items-center gap-sm">
            <CText className="text-text-primary text-xl font-fsalbert-bold">{notification.title}</CText>
            <CText className="text-text-muted text-sm font-fsalbert">{notification.created_at
                ? getRelativeTime(notification.created_at)
                : ""}</CText>
          </View>
          <CText className="text-text-secondary text-base mt-xs">{notification.subtitle}</CText>
        </View>
        {notification.image_url && (
          <View className="bg-primary-800 overflow-hidden rounded-md w-20 h-20">
            <Image
              source={{ uri: notification.image_url }}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
        )}
      </View>
      {notification.message && (
        <CText className="text-text-primary text-sm text-right mt-sm">{notification.message}</CText>
      )}
      {!isClicked && (
        <View
          style={{
            transform: [{ translateY: "-50%" }, { translateX: 8 }],
          }}
          className="flex-row-reverse absolute top-0 right-0 bg-background-tertiary px-sm rounded-lg items-center gap-sm">
          <View className="bg-error p-xs rounded-full" />
          <CText className="text-error text-sm">
            جديد
          </CText>
        </View>
      )}
      <WebPage
        url={webPageUrl}
        visible={webPageVisible}
        setVisible={setWebPageVisible}
        title={notification.title}
      />
    </TouchableOpacity>
  );
}