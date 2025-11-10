import { MainStackParamList } from "@/app/stacks/main-stack";
import CircleProgress from "@/components/CircleProgress";
import CText from "@/components/CustomTextCom";
import { useNotify } from "@/components/Notifys";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import {
  CheckCircleIcon,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Lock,
  VideoIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import Animated, { FadeIn, FadeOut, Layout } from "react-native-reanimated";

interface ChapterProps {
  title: string;
  items: any[];
  course: string;
}

export default function Chapter({ title, items, course }: ChapterProps) {
  const { profile, isTester } = useStore();
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [videos, setVideos] = useState<
    { id: string; title: string; accessable: boolean }[]
  >([]);
  const { notify } = useNotify();
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        setLoading(true);
        const { data: urlsData } = await supabase
          .from("urls")
          .select("*")
          .in(
            "video_id",
            items.map((item) => item.id)
          );

        if (urlsData) {
          setVideos(
            items.map((video) => ({
              id: video.id,
              title: video.title,
              accessable: urlsData.find((url) => url.video_id === video.id)?.url
                ? true
                : false,
            }))
          );
        }
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    fetchVideos();
  }, [items]);

  return (
    <View>
      <TouchableOpacity
        onPress={() => setExpanded((prev) => !prev)}
        className="flex-row items-center justify-between px-sm py-3 gap-md bg-background-secondary rounded-lg my-md"
      >
        {expanded ? (
          <ChevronUp color={getThemeColors().secondary} size={20} />
        ) : (
          <ChevronDown color={getThemeColors().text.primary} size={20} />
        )}
        <CText className="text-lg font-fsalbert-bold text-text-primary text-right flex-1">
          {title}
        </CText>
        {items.length > 0 &&
        items.every((item) => profile?.views?.includes(item.id)) ? (
          <CheckCircleIcon color={getThemeColors().success} size={20} />
        ) : (
          <CircleProgress
            size={20}
            stroke={getThemeColors().secondary}
            progress={
              items.length > 0
                ? items.filter((item) => profile?.views?.includes(item.id))
                    .length / items.length
                : 0
            }
            strokeWidth={10}
            props={{ className: "mr-xs" }}
          />
        )}
      </TouchableOpacity>
        {expanded && (
          <Animated.View
            entering={FadeIn.duration(300)}
            exiting={FadeOut.duration(200)}
            layout={Layout.springify().damping(100)}
            className="gap-md overflow-hidden"
          >
            {items.length === 0 ? (
              <CText className="text-text-secondary text-lg text-center py-xs">
                لا يوجد عناصر
              </CText>
            ) : (
              loading ? (
                <ActivityIndicator size="large" color={getThemeColors().text.primary} />
              ) : (
                videos.filter((item) => (item.accessable && isTester) || (!isTester)).map((item, idx) => (
                  <Animated.View
                    key={item.id || idx}
                    entering={FadeIn.delay(idx * 50).duration(300)}
                    exiting={FadeOut.duration(200)}
                    layout={Layout.springify().damping(100)}
                  >
                    <TouchableOpacity
                      onPress={() =>
                        item.accessable
                          ? navigation.navigate("WatchPage", { id: item.id, course: course })
                          : notify({
                            title: "يجب عليك الاشتراك في الدورة لمشاهدة الفيديو",
                            type: "error",
                            with_timeout: true,
                            id: Date.now(),
                          })
                      }
                      className="flex-row items-center justify-end gap-sm p-4 mx-sm bg-background-tertiary rounded-lg"
                    >
                      {!item.accessable ? (
                        <Lock color={getThemeColors().text.primary} size={20} />
                      ) : profile?.views?.includes(item.id) ? (
                        <CheckCircleIcon color={getThemeColors().success} size={20} />
                      ) : (
                        <ChevronLeft
                          color={getThemeColors().text.primary}
                          size={20}
                        />
                      )}
                      <CText className="text-text-primary text-lg text-right flex-1">
                        {item.title || String(item)}
                      </CText>
                      <VideoIcon color={getThemeColors().text.primary} size={20} />
                    </TouchableOpacity>
                  </Animated.View>
                ))
              )
            )}
          </Animated.View>
        )}
    </View>
  );
}
