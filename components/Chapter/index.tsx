import { MainStackParamList } from "@/app/stacks/main-stack";
import CircleProgress from "@/components/CircleProgress";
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
import { ActivityIndicator, Pressable, Text, View } from "react-native";

interface ChapterProps {
  title: string;
  items: any[];
}

export default function Chapter({ title, items }: ChapterProps) {
  const { profile, isTester } = useStore();
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [videos, setVideos] = useState<
    { id: string; title: string; accessable: boolean }[]
  >([]);

  useEffect(() => {
    const fetchVideos = async () => {
      console.log(items);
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
  }, []);

  return (
    <View>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        className="flex-row items-center justify-between px-sm py-3 gap-md bg-background-secondary rounded-lg my-md"
      >
        {expanded ? (
          <ChevronUp color={getThemeColors().secondary} size={20} />
        ) : (
          <ChevronDown color={getThemeColors().text.primary} size={20} />
        )}
        <Text className="text-lg font-bold text-text-primary text-right flex-1">
          {title}
        </Text>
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
      </Pressable>
      {expanded && (
        <View className="gap-md">
          {items.length === 0 ? (
            <Text className="text-text-secondary text-lg text-center py-xs">
              لا يوجد عناصر
            </Text>
          ) : (
            loading ? (
              <ActivityIndicator size="large" color={getThemeColors().text.primary} />
            ) : (
            videos.filter((item) => item.accessable && isTester).map((item, idx) => (
              <Pressable
                onPress={() =>
                  item.accessable
                    ? navigation.navigate("WatchPage", { id: item.id })
                    : null
                }
                key={item.id || idx}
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
                <Text className="text-text-primary text-lg text-right flex-1">
                  {item.title || String(item)}
                </Text>
                <VideoIcon color={getThemeColors().text.primary} size={20} />
              </Pressable>
            )))
          )}
        </View>
      )}
    </View>
  );
}
