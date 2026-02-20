import { MainStackParamList } from "@/app/stacks/main-stack";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { Hourglass, Lock } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Pause, Play } from "../../../assets/custom-icons";

export interface VideoCardProps {
  video: {
    id: string;
    title: string;
    thumbnail?: string;
  };
  currentVideoId?: string;
  isViewed: boolean;
  hasUrl: boolean;
  course?: string;
  fallbackThumbnail?: string;
  onPress?: (videoId: string) => void;
}

export default function VideoCard({
  video,
  currentVideoId,
  isViewed,
  hasUrl,
  course,
  fallbackThumbnail,
  onPress,
}: VideoCardProps) {
  const {profile} = useStore();
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { notify } = useNotify();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (onPress) {
      onPress(video.id);
      return;
    }

    if (hasUrl) {
      if (currentVideoId !== video.id) {
        navigation.replace("WatchPage", {
          id: video.id,
          course: course,
        });
      }
    } else {
      notify({
        id: Date.now(),
        title: profile.is_tester ? "الفيديو تحت الاعداد يرجى الانتضار" : "الفيديو غير متاح عليك الاشتراك للمشاهدة",
        type: "warning",
      });
    }
  };

  const isCurrentVideo = currentVideoId === video.id;
  const showCheckmark = hasUrl && isViewed;

  const thumbnailUri = video.thumbnail || fallbackThumbnail || "";

  return (
    <TouchableOpacity
      className={`flex-row-reverse items-center gap-sm w-full p-xs bg-background-secondary rounded-lg`}
      onPress={handlePress}
    >
      <Image
        source={{ uri: thumbnailUri }}
        cachePolicy="memory-disk"
        contentFit="cover"
        style={{ width: 90, aspectRatio: 16 / 9, borderRadius: 12, alignSelf: "flex-start" }}
      />
      <View className="flex-row-reverse flex-1 items-center gap-sm pl-md">
        <CText className="text-text-primary text-sm font-fsalbert-bold flex-1 text-right">
          {video.title}
        </CText>
        {isCurrentVideo ? (
          <Pause size={24} color={getThemeColors().text.primary} />
        ) : hasUrl ? (
          <Play size={24} color={getThemeColors().text.primary} />
        ) : profile.is_tester ? (
          <Hourglass color={getThemeColors().text.primary} size={20} />
        ) : (
          <Lock color={getThemeColors().text.primary} size={24} />
        )}
      </View>
    </TouchableOpacity>
  );
}
