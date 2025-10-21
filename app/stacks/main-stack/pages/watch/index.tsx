import { BookMarkIcon, ScreenRotationIcon } from "@/assets/custom-icons";
import MCQCard from "@/components/Cards/MCQCard";
import Chapter from "@/components/Chapter";
import Empty from "@/components/Empty";
import Tabs from "@/components/Tabs";
import Tutorial from "@/components/Tutorial/Index";
import VideoPlayer from "@/components/VideoPlayer";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useNavigation, useRoute } from "@react-navigation/native";
import { usePreventScreenCapture } from "expo-screen-capture";
import {
  BookmarkIcon,
  BookOpenIcon,
  ChevronLeft,
  CircleQuestionMark,
  Eye,
  InfoIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function WatchPage() {
  usePreventScreenCapture();
  const navigation = useNavigation();
  const route = useRoute();
  const { id } = route.params as { id: string };
  const { profile, setProfile } = useStore();
  const [loading, setLoading] = useState("video");
  const [video, setVideo] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [chapters, setChapters] = useState<any>(null);
  const [videos, setVideos] = useState<any>(null);
  const [mcqRows, setMcqRows] = useState<any>(null);
  const [mcqsRows, setMcqsRows] = useState<any>(null);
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
      label: "الاسئلة",
      icon: <CircleQuestionMark color={getThemeColors().text.primary} />,
      content: (
        <View className="m-md gap-md">
          {mcqRows?.map((mcq_item: any, index: number) => (
            <MCQCard
              key={mcq_item.id}
              mcq_item={mcq_item}
              mcqsRows={mcqsRows?.filter(
                (mcq: any) => mcq.MCQ_id === mcq_item.id
              )}
              index={index}
            />
          ))}
          {mcqRows && mcqRows.length === 0 && <Empty message="لا يوجد اسآلة"/>}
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
    let fetchedVideoData: any = null;
    const fetchData = async () => {
      setLoading("video");
      try {
        const { data: videoData, error: videoError } = await supabase
          .from("videos")
          .select("*")
          .eq("id", id)
          .single();

        const { data: videoUrlData } = await supabase
          .from("urls")
          .select("url")
          .eq("video_id", id)
          .single();

        if (videoError) {
          console.error("Error fetching video:", videoError.message);
        }
        if (isMounted) {
          setVideo(videoData);
          setVideoUrl(videoUrlData?.url);
        }
        fetchedVideoData = videoData;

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

        let mcqRows: any[] = [];
        const { data: mcqData, error: mcqError } = await supabase
          .from("MCQ")
          .select("*")
          .eq("video_id", id);

        if (mcqError) {
          console.error("Error fetching MCQ rows:", mcqError.message);
        } else {
          mcqRows = mcqData || [];
          setMcqRows(mcqRows);
        }

        let mcqsRows: any[] = [];
        const mcqIds = mcqRows.map((row: any) => row.id);
        if (mcqIds.length > 0) {
          const { data: mcqsData, error: mcqsError } = await supabase
            .from("MCQs")
            .select("*")
            .in("MCQ_id", mcqIds);

          if (mcqsError) {
            console.error("Error fetching MCQs rows:", mcqsError.message);
          } else {
            mcqsRows = mcqsData || [];
            setMcqsRows(mcqsRows);
          }
        }
      } catch (err) {
        console.error("Unexpected error fetching video and related data:", err);
      } finally {
        setLoading("");
        if (profile && id) {
          const isNewView = Array.isArray(profile.views)
            ? !profile.views.includes(id)
            : true;
          if (!isNewView) return;
          const updatedViews = Array.isArray(profile.views)
            ? [...profile.views, id]
            : [id];
          try {
            await supabase
              .from("profiles")
              .update({ views: updatedViews })
              .eq("id", profile.id);
            setProfile({ ...profile, views: updatedViews });
            try {
              const currentViews = Number(fetchedVideoData?.views ?? 0);
              const nextViews = currentViews + 1;
              const { error: viewsError } = await supabase
                .from("videos")
                .update({ views: nextViews })
                .eq("id", id);
              if (viewsError) {
                console.error(
                  "Error incrementing video views:",
                  viewsError.message
                );
              } else {
                setVideo((prev: any) => ({ ...prev, views: nextViews }));
              }
            } catch (incrementErr) {
              console.error(
                "Unexpected error incrementing video views:",
                incrementErr
              );
            }
          } catch (updateError) {
            console.error("Error updating views:", updateError);
          }
        }
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [id, profile, setProfile]);

  const handleBookmark = async () => {
    if (!profile) return;
    if (profile.bookmark_videos?.includes(id)) {
      // Remove bookmark
      setLoading("bookmark");
      const updatedBookmarks = profile.bookmark_videos.filter(
        (vid: string) => vid !== id
      );
      try {
        const { error } = await supabase
          .from("profiles")
          .update({ bookmark_videos: updatedBookmarks })
          .eq("id", profile.id);
        if (error) {
          console.error("Error removing bookmark:", error.message);
        } else {
          setProfile({ ...profile, bookmark_videos: updatedBookmarks });
        }
      } catch (err) {
        console.error("Unexpected error removing bookmark:", err);
      } finally {
        setLoading("");
      }
    } else {
      // Add bookmark
      setLoading("bookmark");
      const updatedBookmarks = [...(profile.bookmark_videos || []), id];
      try {
        const { error } = await supabase
          .from("profiles")
          .update({ bookmark_videos: updatedBookmarks })
          .eq("id", profile.id);
        if (error) {
          console.error("Error adding bookmark:", error.message);
        } else {
          setProfile({ ...profile, bookmark_videos: updatedBookmarks });
        }
      } catch (err) {
        console.error("Unexpected error adding bookmark:", err);
      } finally {
        setLoading("");
      }
    }
  };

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
              icon: (
                <BookmarkIcon size={32} color={getThemeColors().white} />
              ),
              description:
                "يمكنك حفظ الفيديوهات التي ترغب في مشاهدتها لاحقاً",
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
        className="aspect-video w-full bg-gray-500"
      >
        <VideoPlayer
          url={videoUrl}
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
            <Pressable onPress={handleBookmark}>
              {loading === "bookmark" ? (
                <ActivityIndicator
                  size="small"
                  color={getThemeColors().secondary}
                />
              ) : (
                <BookMarkIcon
                  filled={profile?.bookmark_videos?.includes(id)}
                  color={
                    profile?.bookmark_videos?.includes(id)
                      ? getThemeColors().secondary
                      : getThemeColors().text.primary
                  }
                />
              )}
            </Pressable>
            <Text className="text-text-primary text-right text-2xl font-bold">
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
