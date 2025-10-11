import { ScreenRotationIcon } from "@/assets/custom-icons";
import Chapter from "@/components/Chapter";
import Tabs from "@/components/Tabs";
import Tutorial from "@/components/Tutorial/Index";
import VideoPlayer from "@/components/VideoPlayer";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import { useNavigation, useRoute } from "@react-navigation/native";
import { usePreventScreenCapture } from "expo-screen-capture";
import {
  BookmarkIcon,
  BookOpenIcon,
  ChevronLeft,
  Eye,
  InfoIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function WatchPage() {
  usePreventScreenCapture();
  const route = useRoute();
  const navigation = useNavigation();
  const { id } = route.params as { id: string };
  const [video, setVideo] = useState<any>(null);
  const [chapters, setChapters] = useState<any>(null);
  const [videos, setVideos] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState<any>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const tabs = [
    {
      label: "المحتوى",
      icon: <BookOpenIcon color={getThemeColors().text.primary} />,
      content: (
        <View className="mx-md">
          {chapters?.map((chapter: any) => (
            <Chapter
              key={chapter.id}
              title={chapter.title}
              items={videos?.filter(
                (video: any) => video.chapter === chapter.id
              )}
            />
          ))}
        </View>
      ),
    },
    {
      label: "التفاصيل",
      icon: <InfoIcon color={getThemeColors().text.primary} />,
      content: (
        <View className="m-md gap-sm">
          <View className="flex-row-reverse bg-background-secondary rounded-lg p-sm justify-center items-center gap-sm">
            <Eye size={24} color={getThemeColors().text.primary} />
            <Text className="text-text-primary text-lg font-bold mb-1">
              {(video && video.views > 0 ? video.views : 0).toLocaleString()}
            </Text>
          </View>
          <Text className="text-text-primary text-lg font-bold mb-1 text-right">
            الوصف
          </Text>
          <Text className="text-text-secondary text-md mb-1 text-right">
            {video?.description}
          </Text>
          <Text className="text-text-secondary text-md mb-1 text-right">
            {video?.created_at
              ? new Date(video.created_at).toLocaleDateString("ar-EG", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : ""}
          </Text>
        </View>
      ),
    },
  ];

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        const { data: videoData, error: videoError } = await supabase
          .from("videos")
          .select("*")
          .eq("id", id)
          .single();
        if (videoError) {
          console.error("Error fetching video:", videoError.message);
        }
        if (isMounted) {
          setVideo(videoData);
        }

        let courseId = videoData?.course;
        if (courseId) {
          const { data: videosData, error: videosError } = await supabase
            .from("videos")
            .select("*")
            .eq("course", courseId);

          if (videosError) {
            console.error(
              "Error fetching related videos:",
              videosError.message
            );
          }
          if (isMounted) {
            setVideos(videosData);
          }

          const chapterIds = Array.isArray(videosData)
            ? [
                ...new Set(
                  videosData.map((v: any) => v.chapter).filter(Boolean)
                ),
              ]
            : [];

          if (chapterIds.length > 0) {
            const { data: chaptersData, error: chaptersError } = await supabase
              .from("chapters")
              .select("*")
              .in("id", chapterIds);

            if (chaptersError) {
              console.error("Error fetching chapters:", chaptersError.message);
            }
            if (isMounted) {
              setChapters(chaptersData);
            }
          } else {
            if (isMounted) {
              setChapters([]);
            }
          }
        } else {
          if (isMounted) {
            setVideos([]);
            setChapters([]);
          }
        }

        const { data: videoUrlData, error: videoUrlError } = await supabase
          .from("urls")
          .select("url")
          .eq("video_id", id)
          .single();

        if (videoUrlError) {
          console.error("Error fetching video URL:", videoUrlError.message);
        }
        if (isMounted) {
          setVideoUrl(videoUrlData);
        }
      } catch (err) {
        console.error("Unexpected error fetching video and related data:", err);
      } finally {
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [id]);

  return (
    <SafeAreaView edges={isFullscreen ? [] : ["bottom", "top"]} className="flex-1">
      {!isFullscreen && (
        <View className="flex-row-reverse items-center justify-end">
          <Pressable
            className="flex-row-reverse items-center p-4 bg-background-primary"
            onPress={() => navigation.goBack()}
          >
            <Text className="text-text-primary text-md font-bold">العودة</Text>
            <ChevronLeft size={24} color={getThemeColors().text.primary} />
          </Pressable>
        </View>
      )}
      {!isFullscreen && (
        <Tutorial
          title="ميزات صفحة المشاهدة"
          content={[
            {
              title: "مشاهدة بوضع ملئ الشاشة",
              icon: (
                <ScreenRotationIcon size={32} color={getThemeColors().white} />
              ),
              description:
                "يمكنك المشاهدة بوضع ملئ الشاشة عن طريق تدوير الشاشة الى الجانب",
            },
            {
              title: "حفظ الفيديوهات",
              icon: <BookmarkIcon size={32} color={getThemeColors().white} />,
              description: "يمكنك حفظ الفيديوهات التي ترغب في مشاهدتها لاحقاً",
            },
          ]}
        />
      )}
      <View
        style={{
          shadowColor: getThemeColors().background.secondary,
          shadowOpacity: 1,
          shadowRadius: 50,
        }}
        className="aspect-video"
      >
        <VideoPlayer
          url={videoUrl?.url}
          style={{
            width: "100%",
            height: "100%",
            backgroundColor: getThemeColors().background.primary,
          }}
          isFullscreen={isFullscreen}
          setIsFullscreen={setIsFullscreen}
        />
      </View>
      {!isFullscreen && (
        <ScrollView className="flex-1">
          <View className="flex-row items-center justify-between p-4">
            <Text className="text-text-primary flex-1 text-right text-2xl font-bold">
              {video?.title}
            </Text>
          </View>
          <Tabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export default WatchPage;
