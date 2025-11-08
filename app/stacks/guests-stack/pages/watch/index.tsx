import Button from "@/components/Button";
import CText from "@/components/CustomTextCom";
import { VideoPlayerHandle } from "@/components/VideoPlayer";
import VideoPlayerContext from "@/components/VideoPlayer/VideoContext";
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
  BookOpenIcon,
  ChevronLeft,
  ListVideo,
  Lock
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Pause, Play } from "@/assets/custom-icons";
import aiServiceGif from "@/assets/custom-icons/ai-service.gif";
import { useNotify } from "@/components/Notifys";
import { Image } from "expo-image";
import type { GuestStackParamList } from "../../index";

function WatchPage() {
  const navigation =
    useNavigation<NativeStackNavigationProp<GuestStackParamList>>();
  const playerRef = useRef<VideoPlayerHandle | null>(null);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const route = useRoute();
  const { id } = route.params as { id: string };
  const [loading, setLoading] = useState("video");
  const { notify } = useNotify();
  const { winterTheme, setWinterTheme, isTester } = useStore();
  const previousWinterTheme = useRef<boolean | null>(null);
  const [video, setVideo] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [chapters, setChapters] = useState<any>(null);
  const [videos, setVideos] = useState<any>(null);
  const [videoUrls, setVideoUrls] = useState<any>(null);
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

      } catch (err) {
        console.error("Unexpected error fetching video and related data:", err);
      } finally {
        setLoading("");
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [
    id,
    winterTheme,
    setWinterTheme,
  ]);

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
            className={`flex-row flex-1 items-center gap-sm rounded-lg p-sm pl-md bg-background-secondary`}
            onPress={() => {
              if (video?.course) {
                navigation.navigate("CoursePage", { id: String(video.course) });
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
        {!isTester && (
          <View className="gap-md mx-sm flex-row items-center p-sm rounded-lg bg-background-secondary">
            <CText className="text-text-primary bg-primary-200 rounded-md px-md py-xs text-right font-fsalbert-bold">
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
        )}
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
                  .filter((video: any) => videoUrls?.find((v: any) => v.video_id === video.id)?.video_id)
                  .map((video: any) => (
                    <View key={video.id} className="gap-sm">
                    <TouchableOpacity
                      className={`p-md rounded-lg flex-row items-center gap-sm ${id === video.id ? "bg-green-200" : "bg-background-secondary"}`}
                      onPress={() => {
                        if (
                          videoUrls?.find((v: any) => v.video_id === video.id)
                            ?.video_id
                        ) {
                          if (id !== video.id) {
                            navigation.push("WatchPage", { id: video.id });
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
                        <ChevronLeft
                          size={24}
                          color={getThemeColors().text.dark}
                        />
                      ) : (
                        <Lock
                          color={getThemeColors().text.primary}
                          size={24}
                        />
                      )}
                      <CText
                        className={`text-text-dark flex-1 text-right text-md font-fsalbert`}
                      >
                        {video.title}
                      </CText>
                      {id !== video.id ? <Play size={24} color={getThemeColors().text.dark} /> : <Pause size={24} color={getThemeColors().text.dark} />}
                    </TouchableOpacity>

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
