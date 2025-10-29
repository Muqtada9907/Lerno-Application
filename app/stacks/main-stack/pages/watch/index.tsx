import { BookMarkIcon } from "@/assets/custom-icons";
import Button from "@/components/Button";
import MCQCard from "@/components/Cards/MCQCard";
import Chapter from "@/components/Chapter";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import Tabs from "@/components/Tabs";
import { VideoPlayerHandle } from "@/components/VideoPlayer";
import VideoPlayerContext from "@/components/VideoPlayer/VideoContext";
import { updateStreak } from "@/hooks/functions/streak";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { usePreventScreenCapture } from "expo-screen-capture";
import {
  BookOpenIcon,
  ChevronLeft,
  CircleQuestionMark,
  Eye,
  InfoIcon
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function WatchPage() {
  usePreventScreenCapture();
  const navigation = useNavigation();
  const playerRef = useRef<VideoPlayerHandle | null>(null);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const route = useRoute();
  const { id } = route.params as { id: string };
  const { profile, setProfile, setStreak, setHighestStreak, streak, highestStreak } = useStore();
  const [loading, setLoading] = useState("video");
  const [video, setVideo] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [chapters, setChapters] = useState<any>(null);
  const [videos, setVideos] = useState<any>(null);
  const [mcqRows, setMcqRows] = useState<any>(null);
  const [mcqsRows, setMcqsRows] = useState<any>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      navigation.setOptions({
        gestureEnabled: !isFullscreen,
      });
    }, [navigation, isFullscreen])
  );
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
          {mcqRows && mcqRows.length === 0 && <Empty message="لا يوجد اسآلة" />}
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
            <CText className="text-text-primary text-lg font-bold mb-1">
              {(video && video.views > 0 ? video.views : 0).toLocaleString()}
            </CText>
          </View>
          <CText className="text-text-primary text-lg font-bold mb-1 text-right">
            الوصف
          </CText>
          <CText className="text-text-secondary text-md mb-1 text-right">
            {video?.description}
          </CText>
          <CText className="text-text-secondary text-md mb-1 text-right">
            {video?.created_at
              ? new Date(video.created_at).toLocaleDateString("ar-EG", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : ""}
          </CText>
        </View>
      ),
    },
  ];

  useEffect(() => {
    const updateAspectRatio = async () => {
      try {
        const vInfo = await playerRef.current?.getVideoInfo();
        if (vInfo?.videoWidth && vInfo?.videoHeight) {
          setAspectRatio(vInfo.videoWidth / vInfo.videoHeight);
        }
      } catch {}
    };

    const interval = setInterval(updateAspectRatio, 1000);
    updateAspectRatio(); // Run once immediately

    return () => clearInterval(interval);
  }, []);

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
          // Update daily learning streak locally (idempotent per day)
          try {
            updateStreak({
              streak,
              highestStreak,
              setStreak,
              setHighestStreak,
            });
          } catch (streakErr) {
            console.error("Error updating streak:", streakErr);
          }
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
  }, [id, profile, setProfile, streak, highestStreak, setStreak, setHighestStreak]);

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
      <Button
        title="عودة"
        color={getThemeColors().background.primary}
        className="mr-auto"
        leftIcon={<ChevronLeft color={getThemeColors().text.primary} />}
        onPress={() => navigation.goBack()}
      />
    )}
      <VideoPlayerContext
        playerRef={playerRef}
        aspectRatio={aspectRatio}
        videoUrl={videoUrl}
        setFullScreen={setIsFullscreen}
        onFullScreenChange={setIsFullscreen}
      />
      <ScrollView className="flex-1">
        <View className="flex-row items-start justify-between p-md gap-md">
          <TouchableOpacity onPress={handleBookmark}>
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
          </TouchableOpacity>
          <CText className="text-text-primary text-right flex-1 text-md font-bold">
            {video?.title}
          </CText>
        </View>
        <Tabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />
      </ScrollView>
    </SafeAreaView>
  );
}

export default WatchPage;
