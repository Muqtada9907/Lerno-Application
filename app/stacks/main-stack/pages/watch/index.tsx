import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { VideoPlayerHandle } from "@/components/VideoPlayer";
import VideoPlayerContext from "@/components/VideoPlayer/VideoContext";
import { updateStreak } from "@/hooks/functions/streak";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Bookmark,
  BookmarkCheck,
  BookOpenIcon,
  CheckCircleIcon,
  ChevronLeft,
  ListVideo,
  Lock,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Pause, Play, QuestionMarkIcon } from "@/assets/custom-icons";
import aiServiceGif from "@/assets/custom-icons/ai-service.gif";
import { useNotify } from "@/components/Notifys";
import { Image } from "expo-image";
import type { MainStackParamList } from "../../index";

function WatchPage() {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const playerRef = useRef<VideoPlayerHandle | null>(null);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const route = useRoute();
  const { id, course } = route.params as { id: string; course?: string };
  const {
    profile,
    setProfile,
    setStreak,
    setHighestStreak,
    streak,
    highestStreak,
  } = useStore();
  const [loading, setLoading] = useState("video");
  const { notify } = useNotify();
  const { winterTheme, setWinterTheme, isTester } = useStore();
  const previousWinterTheme = useRef<boolean | null>(null);
  const [video, setVideo] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [chapters, setChapters] = useState<any>(null);
  const [videos, setVideos] = useState<any>(null);
  const [videoUrls, setVideoUrls] = useState<any>(null);
  const [mcqRows, setMcqRows] = useState<any>(null);
  const [mcqsRows, setMcqsRows] = useState<any>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      navigation.setOptions({
        gestureEnabled: !isFullscreen,
      });
      // Store current state and disable winter theme on this page
      if (previousWinterTheme.current === null) {
        previousWinterTheme.current = winterTheme;
      }
      setWinterTheme(false);
      return () => {
        // Restore previous winter theme state when leaving
        if (previousWinterTheme.current !== null) {
          setWinterTheme(previousWinterTheme.current);
          previousWinterTheme.current = null;
        }
      };
    }, [navigation, isFullscreen, setWinterTheme, winterTheme])
  );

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
            .eq("course", courseId)
            .order("created_at", { ascending: true });

          const { data: videoUrlsData } = await supabase
            .from("urls")
            .select("video_id")
            .in("video_id", videosData?.map((v: any) => v.id) || []);

          if (videosError) {
            console.error(
              "Error fetching related videos:",
              videosError.message
            );
          }
          if (isMounted) {
            setVideos(videosData);
            setVideoUrls(videoUrlsData);
            console.log(videoUrlsData);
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
        if (courseId) {
          const { data: mcqData, error: mcqError } = await supabase
            .from("MCQ")
            .select("*")
            .eq("course_id", String(courseId));

          if (mcqError) {
            console.error("Error fetching MCQ rows:", mcqError.message);
            setMcqRows([]);
          } else {
            mcqRows = mcqData || [];
            setMcqRows(mcqRows);
          }

          const mcqIds = mcqRows.map((row: any) => row.id).filter(Boolean);
          if (mcqIds.length > 0) {
            const { data: mcqsData, error: mcqsError } = await supabase
              .from("MCQs")
              .select("*")
              .in("MCQ_id", mcqIds);

            if (mcqsError) {
              console.error("Error fetching MCQs rows:", mcqsError.message);
              setMcqsRows([]);
            } else {
              setMcqsRows(mcqsData || []);
            }
          } else {
            setMcqsRows([]);
          }
        } else {
          setMcqRows([]);
          setMcqsRows([]);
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
  }, [
    id,
    profile,
    setProfile,
    streak,
    highestStreak,
    setStreak,
    setHighestStreak,
    winterTheme,
    setWinterTheme,
  ]);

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
    <SafeAreaView edges={isFullscreen ? [] : ["top"]} className="flex-1">
      {!isFullscreen && (
        <View className="flex-row items-center justify-between gap-sm">
          <Button
            title="عودة"
            color={getThemeColors().background.primary}
            leftIcon={<ChevronLeft color={getThemeColors().text.primary} />}
            onPress={() => navigation.goBack()}
          />
          <CText className="text-text-primary text-lg font-fsalbert-bold mx-md">
            {
              chapters?.find((chapter: any) => chapter.id === video?.chapter)
                ?.title
            }
          </CText>
        </View>
      )}
      <VideoPlayerContext
        playerRef={playerRef}
        aspectRatio={aspectRatio}
        videoUrl={videoUrl}
        setFullScreen={setIsFullscreen}
        onFullScreenChange={setIsFullscreen}
        videoInfo={video}
      />
      <ScrollView className="flex-1">
        <View className="m-sm gap-sm flex-row items-center justify-between">
          <TouchableOpacity
            className={`flex-row items-center gap-sm rounded-lg p-sm pl-md ${profile?.bookmark_videos?.includes(id) ? "bg-secondary" : "bg-background-secondary"}`}
            onPress={handleBookmark}
          >
            <CText
              className={`text-xl font-fsalbert-bold ${profile?.bookmark_videos?.includes(id) ? "text-black" : "text-text-primary"}`}
            >
              حفظ
            </CText>
            {loading === "bookmark" ? (
              <ActivityIndicator
                size="small"
                color={
                  profile?.bookmark_videos?.includes(id)
                    ? getThemeColors().text.dark
                    : getThemeColors().text.primary
                }
              />
            ) : profile?.bookmark_videos?.includes(id) ? (
              <BookmarkCheck
                size={24}
                color={
                  profile?.bookmark_videos?.includes(id)
                    ? getThemeColors().text.dark
                    : getThemeColors().text.primary
                }
              />
            ) : (
              <Bookmark
                size={24}
                color={
                  profile?.bookmark_videos?.includes(id)
                    ? getThemeColors().text.dark
                    : getThemeColors().text.primary
                }
              />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            className={`flex-row flex-1 items-center gap-sm rounded-lg p-sm pl-md bg-background-secondary`}
            onPress={() => {
              if (video?.course) {
                if (!course) {
                  navigation.navigate("CoursePage", {
                    id: String(video.course),
                  });
                } else {
                  navigation.goBack();
                }
              }
            }}
          >
            <ChevronLeft size={24} color={getThemeColors().text.primary} />
            <CText className="text-text-primary flex-1 text-right text-xl font-fsalbert-bold">
              عرض تفاصيل الكورس
            </CText>
            <BookOpenIcon size={24} color={getThemeColors().text.primary} />
          </TouchableOpacity>
        </View>
        <View className="gap-md mx-sm flex-row items-center p-sm rounded-lg bg-background-secondary">
          <CText className="text-text-dark bg-primary-200 rounded-md px-md py-xs text-right font-fsalbert-bold">
            قريباً
          </CText>
          <CText className="text-text-primary flex-1 text-lg text-right font-fsalbert-bold">
            تلخيص الفيديو بالذكاء الاصطناعي
          </CText>
          <Image
            source={aiServiceGif}
            cachePolicy="memory-disk"
            contentFit="contain"
            style={{ width: 40, height: 40 }}
          />
        </View>
        <View className="gap-lg flex-row items-center mx-lg justify-end">
          <CText className="text-text-primary text-lg font-fsalbert-bold">
            {video?.created_at
              ? new Date(video.created_at).toLocaleDateString("ar-EG", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : ""}
          </CText>
          <View className="w-2 h-2 bg-text-primary rounded-full" />
          <CText className="text-text-primary text-lg font-fsalbert-bold">
            {Intl.NumberFormat("en", {
              notation: "compact",
              maximumFractionDigits: 1,
            }).format(Number(video?.views ?? 0))}{" "}
            مشاهدة
          </CText>
        </View>
        <View className="m-md gap-lg">
          {chapters?.map((chapter: any) => (
            <View key={chapter.id}>
              <View className="flex-row items-center gap-sm mb-md">
                <CText className="text-primary-800 flex-1 text-right text-lg font-fsalbert-bold">
                  {chapter.title}
                </CText>
                <ListVideo size={32} color={getThemeColors().primary[800]} />
              </View>

              <View className="gap-sm">
                {videos
                  ?.filter((video: any) => video.chapter === chapter.id)
                  .map((video: any) => (
                    <View key={video.id} className="gap-sm">
                      <TouchableOpacity
                        className={`p-md rounded-lg flex-row items-center gap-sm ${id === video.id ? (profile?.views?.includes(video.id) ? "bg-green-200" : "bg-background-tertiary") : profile?.views?.includes(video.id) ? "bg-green-100" : "bg-background-secondary"}`}
                        onPress={() => {
                          if (
                            videoUrls?.find((v: any) => v.video_id === video.id)
                              ?.video_id
                          ) {
                            if (id !== video.id) {
                              navigation.push("WatchPage", {
                                id: video.id,
                                course: course,
                              });
                            }
                          } else {
                            notify({
                              id: Date.now(),
                              title: "الفيديو غير متاح عليك الاشتراك للمشاهدة",
                              type: "warning",
                            });
                          }
                        }}
                      >
                        {videoUrls?.find((v: any) => v.video_id === video.id)
                          ?.video_id ? (
                          profile?.views?.includes(video.id) ? (
                            <CheckCircleIcon
                              size={24}
                              color={getThemeColors().success}
                            />
                          ) : (
                            <ChevronLeft
                              size={24}
                              color={getThemeColors().text.primary}
                            />
                          )
                        ) : (
                          <Lock
                            color={getThemeColors().text.primary}
                            size={24}
                          />
                        )}
                        <CText
                          className={`text-text-${profile?.views?.includes(video.id) ? "dark" : "primary"} flex-1 text-right text-md font-fsalbert`}
                        >
                          {video.title}
                        </CText>
                        {id !== video.id ? (
                          <Play size={24} color={getThemeColors().text.dark} />
                        ) : (
                          <Pause size={24} color={getThemeColors().text.dark} />
                        )}
                      </TouchableOpacity>
                      {mcqRows
                        ?.filter((m: any) => m.video_id === video.id)
                        .map((m: any) => (
                          <TouchableOpacity
                            key={m.id}
                            className="flex-row items-center gap-sm"
                            onPress={() => {
                              navigation.navigate("MCQPage", {
                                MCQ: m,
                                MCQs: mcqsRows,
                              });
                            }}
                          >
                            <View className="flex-row items-center gap-sm bg-background-secondary p-sm rounded-lg flex-1">
                              <CText className="text-text-primary text-xs text-right font-fsalbert flex-1">
                                {m.title}
                              </CText>
                              <QuestionMarkIcon
                                size={24}
                                color={getThemeColors().primary[800]}
                              />
                            </View>
                            <View className="h-4 w-4 m-md bg-primary-800 rounded-sm" />
                          </TouchableOpacity>
                        ))}
                    </View>
                  ))}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default WatchPage;
