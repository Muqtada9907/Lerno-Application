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
  Clock,
  ListVideo,
  Lock,
  MessageCircle,
  Pen,
  Reply,
  Send,
  XIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Pause, Play, QuestionMarkIcon } from "@/assets/custom-icons";
import BottomSheet from "@/components/BottomSheet";
import ResourceCard, { Resource } from "@/components/Cards/Resource_Card";
import Comment, { CommentProps } from "@/components/Comment";
import { useNotify } from "@/components/Notifys";
import Input from "@/components/TextInput";
import { BottomSheetModal, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { ScrollView as GHScrollView } from "react-native-gesture-handler";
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
  const { bottom: safeAreaInsets } = useSafeAreaInsets();
  const [videos, setVideos] = useState<any>(null);
  const [videoUrls, setVideoUrls] = useState<any>(null);
  const [mcqRows, setMcqRows] = useState<any>(null);
  const [mcqsRows, setMcqsRows] = useState<any>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [comment, setComment] = useState<string>("");
  const [comments, setComments] = useState<CommentProps[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [addComentLoading, setAddComentLoading] = useState(false);
  const commentsBottomSheetRef = useRef<BottomSheetModal>(null);
  const [resource, setResource] = useState<Resource | null>(null);
  const [replyingTo, setReplyingTo] = useState<{
    display_name: string;
    id: string;
    comment: string;
  } | null>(null);

  const AddComment = async () => {
    setAddComentLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const { data, error } = await supabase
        .from("comments")
        .insert({
          user_id: profile.id,
          video_id: id,
          course_id: course,
          comment: comment,
          replied_to: replyingTo?.id || null,
        })
        .select("*")
        .single();

      if (error) {
        console.error(error);
      }
      if (data) {
        setComments([data, ...comments]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddComentLoading(false);
      setComment("");
      setReplyingTo(null);
    }
  };

  const OpenComments = async () => {
    commentsBottomSheetRef.current?.expand();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setComment("");
    try {
      setLoadingComments(true);
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("video_id", id)
        .eq("state", "accepted")
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
      }
      if (data) {
        setComments(data);
        console.log(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingComments(false);
    }
  };

  const onReply = (display_name: string, id: string, comment: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setReplyingTo({ display_name, id, comment });
    console.log(display_name, id);
  };

  const seek_to = async (time: number) => {
    const info = await playerRef.current?.getVideoInfo();
    playerRef.current?.seek(time / (info?.durationSeconds || 0));
  };

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions({
        gestureEnabled: !isFullscreen,
      });
      if (previousWinterTheme.current === null) {
        previousWinterTheme.current = winterTheme;
      }
      setWinterTheme(false);
      return () => {
        if (previousWinterTheme.current !== null) {
          setWinterTheme(previousWinterTheme.current);
          previousWinterTheme.current = null;
        }
      };
    }, [navigation, isFullscreen, setWinterTheme, winterTheme]),
  );

  useEffect(() => {
    const updateAspectRatio = async () => {
      try {
        const vInfo = await playerRef.current?.getVideoInfo();
        if (vInfo?.videoWidth && vInfo?.videoHeight) {
          setAspectRatio(vInfo.videoWidth / vInfo.videoHeight);
        }
      } catch { }
    };

    const interval = setInterval(updateAspectRatio, 1000);
    updateAspectRatio();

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
            .order("order", { ascending: true })
            .order("created_at", { ascending: true });

          const { data: videoUrlsData } = await supabase
            .from("urls")
            .select("video_id")
            .in("video_id", videosData?.map((v: any) => v.id) || []);

          if (videosError) {
            console.error(
              "Error fetching related videos:",
              videosError.message,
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
                videosData.map((v: any) => v.chapter).filter(Boolean),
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

        const { data: resourceData, error: resourceError } = await supabase
          .from("resources")
          .select("*")
          .eq("video_id", id)
          .maybeSingle();

        if (resourceError) {
          console.error("Error fetching resources:", resourceError.message);
          setResource(null);
        }
        setResource(resourceData || null);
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
                  viewsError.message,
                );
              } else {
                setVideo((prev: any) => ({ ...prev, views: nextViews }));
              }
            } catch (incrementErr) {
              console.error(
                "Unexpected error incrementing video views:",
                incrementErr,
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
        (vid: string) => vid !== id,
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
      {/* {!isFullscreen && (
        <View className="flex-row items-center gap-sm">
          <CText className="text-text-primary text-lg flex-1 text-right font-fsalbert-bold mx-md">
            {
              chapters?.find((chapter: any) => chapter.id === video?.chapter)
                ?.title
            }
          </CText>
          <Button
            title="عودة"
            color={getThemeColors().background.primary}
            rightIcon={<ChevronRight color={getThemeColors().text.primary} />}
            onPress={() => navigation.goBack()}
          />
        </View>
      )} */}
      <VideoPlayerContext
        playerRef={playerRef}
        aspectRatio={aspectRatio}
        videoUrl={videoUrl}
        setFullScreen={setIsFullscreen}
        onFullScreenChange={setIsFullscreen}
        videoInfo={video}
      />
      <View className="flex-1">
        <ScrollView className="flex-1">
          <CText className="text-right text-text-primary font-fsalbert-bold mx-md text-lg">
            {video?.title}
          </CText>
          <View className="gap-md flex-row self-end px-md rounded-full items-center mx-md bg-tertiary justify-end">
            <CText className="text-black text-lg font-fsalbert-bold">
              {video?.created_at
                ? new Date(video.created_at).toLocaleDateString("ar-EG", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
                : ""}
            </CText>
            <View className="w-2 h-2 bg-black rounded-full" />
            <CText className="text-black text-lg font-fsalbert-bold">
              {Intl.NumberFormat("en", {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format(Number(video?.views ?? 0))}{" "}
              مشاهدة
            </CText>
          </View>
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

          {resource && (
            <View className="mb-sm mx-sm">
              <ResourceCard resource={resource} videoTitle={video?.title} />
            </View>
          )}
          {/* <View className="gap-md mx-sm flex-row items-center p-sm rounded-lg bg-background-secondary">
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
        </View> */}
          <TouchableOpacity
            onPress={OpenComments}
            className="bg-background-secondary border-dashed border p-sm mx-sm items-end rounded-lg"
          >
            <View className="flex-row-reverse gap-sm pb-sm w-full">
              <MessageCircle size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary">التعليقات</CText>
            </View>
            <View className="flex-row-reverse gap-sm p-sm bg-background-tertiary items-center rounded-md">
              <View className="bg-secondary w-12 h-12 rounded-full overflow-hidden">
                <Image
                  source={profile?.avatar_url}
                  style={{ width: "100%", height: "100%" }}
                  cachePolicy="memory-disk"
                  contentFit="cover"
                />
              </View>

              <CText className="text-text-primary flex-1 text-lg text-right font-fsalbert-bold">
                قم باضافة تعليق مناسب!
              </CText>
            </View>
          </TouchableOpacity>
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
                              videoUrls?.find(
                                (v: any) => v.video_id === video.id,
                              )?.video_id
                            ) {
                              if (id !== video.id) {
                                navigation.replace("WatchPage", {
                                  id: video.id,
                                  course: course,
                                });
                              }
                            } else {
                              notify({
                                id: Date.now(),
                                title:
                                  "الفيديو غير متاح عليك الاشتراك للمشاهدة",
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
                            <Play
                              size={24}
                              color={getThemeColors().text.dark}
                            />
                          ) : (
                            <Pause
                              size={24}
                              color={getThemeColors().text.dark}
                            />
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
                                  MCQs: mcqsRows.filter((mcq: any) => mcq.MCQ_id === m.id),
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
        <BottomSheet
          onClose={() => commentsBottomSheetRef.current?.close()}
          ref={commentsBottomSheetRef}
          snapPoints={["100%"]}
          scrollable
        >
          <BottomSheetScrollView
            className="flex-1 overflow-visible"
            style={{ marginBottom: safeAreaInsets }}
          >
            <CText className="text-text-primary text-lg text-center font-fsalbert-bold">
              التعليقات
            </CText>
            {replyingTo && (
              <View className="flex-row-reverse items-center gap-sm">
                <Reply size={24} color={getThemeColors().text.primary} />
                <CText className="text-text-primary text-md text-center font-fsalbert-bold">
                  {replyingTo.display_name}
                </CText>
                <CText className="text-text-primary flex-1 text-md text-right font-fsalbert">
                  {replyingTo.comment}
                </CText>
                <TouchableOpacity onPress={() => setReplyingTo(null)}>
                  <XIcon size={24} color={getThemeColors().text.primary} />
                </TouchableOpacity>
              </View>
            )}
            <Input
              rightIcon={
                <Pen size={24} color={getThemeColors().text.primary} />
              }
              value={comment}
              placeholder="اكتب تعليقا مناسبا"
              onChange={(e) => setComment(e.nativeEvent.text)}
              maxLength={50}
              leftIcon={
                addComentLoading ? (
                  <ActivityIndicator />
                ) : (
                  <TouchableOpacity
                    onPress={AddComment}
                    className={`bg-primary-800 p-sm rounded-md ${comment.length === 0 ? "bg-primary-400" : ""}`}
                    disabled={comment.length === 0}
                  >
                    <Send size={20} color={getThemeColors().white} />
                  </TouchableOpacity>
                )
              }
            />
            <CText className="text-right mx-md text-text-primary">{comment.length}/50</CText>
            <GHScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
              className="mx-sm overflow-visible mb-md"
              style={{ direction: "rtl" }}
            >
              <TouchableOpacity
                className="bg-tertiary flex-row items-center gap-sm px-sm border border-dashed rounded-full"
                onPress={async () => {
                  const info = await playerRef.current?.getVideoInfo();
                  if (info?.currentTimeFormatted && comment.length < 45) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setComment(
                      (prev) =>
                        `${prev}${prev.length > 0 ? " " : ""}${info.currentTimeFormatted
                        }`,
                    );
                  }
                }}
              >
                <Clock size={18} color={getThemeColors().text.primary} />
                <CText>ادخل الوقت الحالي!</CText>
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-quaternary px-sm border border-dashed rounded-full"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setComment("كانت المحاضرة ممتعة!");
                }}
              >
                <CText>كانت المحاضرة ممتعة!</CText>
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-quaternary px-sm border border-dashed rounded-full"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setComment("شرح ممتاز، شكراً لك");
                }}
              >
                <CText>شرح ممتاز، شكراً لك</CText>
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-quaternary px-sm border border-dashed rounded-full"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setComment("لدي سؤال بخصوص...");
                }}
              >
                <CText>لدي سؤال بخصوص...</CText>
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-quaternary px-sm border border-dashed rounded-full"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setComment("هل يوجد ملفات مرفقة؟");
                }}
              >
                <CText>هل يوجد ملفات مرفقة؟</CText>
              </TouchableOpacity>
            </GHScrollView>
            {loadingComments && (
              <View className="flex-1">
                <ActivityIndicator />
              </View>
            )}
            {comments.length === 0 && !loadingComments && (
              <CText className="text-text-primary text-center p-md bg-quaternary rounded-lg m-2xl border border-dashed">كن اول من يعلق على هذا الفيديو!</CText>
            )}
            {!loadingComments &&
              comments.length > 0 &&
              comments.map((comment, index) => (
                <Comment
                  onDelete={() =>
                    setComments(comments.filter((c) => c.id !== comment.id))
                  }
                  onReply={onReply}
                  key={comment.id}
                  comment={comment}
                  onSeek={seek_to}
                />
              ))}
          </BottomSheetScrollView>
        </BottomSheet>
      </View>
    </SafeAreaView>
  );
}

export default WatchPage;
