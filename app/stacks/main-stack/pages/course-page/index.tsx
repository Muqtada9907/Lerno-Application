import {
  Lerno,
  Play,
  QuestionMarkIcon,
  TelegramIcon,
} from "@/assets/custom-icons";
import MCQCard from "@/components/Cards/MCQCard";
import ResourceCard, { Resource } from "@/components/Cards/Resource_Card";
import VideoCard from "@/components/Cards/VideoCard";
import CircleProgress from "@/components/CircleProgress";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import { useNotify } from "@/components/Notifys";
import ParallaxScrollView from "@/components/ParallaxScrollView";
import Tabs from "@/components/Tabs";
import WebPage from "@/components/WebPage";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import {
  NavigationProp,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  Book,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Brain,
  Check,
  CheckCircle,
  CheckCircleIcon,
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  Compass,
  Copy,
  Eye,
  Info,
  Link,
  ListVideo,
  Lock,
  Package,
  Tag,
} from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Linking,
  Platform,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { MainStackParamList } from "../../index";

// Type definitions
interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: string;
  type: string;
  created_at: string;
}

interface CourseChapter {
  id: string;
  title: string;
  plan_id: string;
  order: number;
}

interface Video {
  id: string;
  title: string;
  description: string;
  chapter: string;
  views: number;
  created_at?: string;
}

interface Plan {
  id: string;
  title: string;
  price: number;
  course_id: string;
}

interface ProcessedPlan extends Plan {
  chapters: CourseChapter[];
  videos: Video[];
}

interface MCQ {
  id: string;
  course_id: string;
  question: string;
  title: string;
  video_id: string;
}

interface MCQOption {
  id: string;
  MCQ_id: string;
  option: string;
  is_correct: boolean;
}

interface Subscription {
  id: string;
  user_id: string;
  course_id: string;
  plan_id: string;
}

interface LoadingState {
  course: boolean;
  subscription: boolean;
  plans: boolean;
  chapters: boolean;
  videos: boolean;
  mcqRows: boolean;
  mcqsRows: boolean;
  resources: boolean;
}

export default function CoursePage() {
  const route = useRoute();
  const { id } = route.params as { id: string };
  const { width: screenWidth } = Dimensions.get("window");
  const isPad = Platform.OS === "ios" && Platform.isPad;
  const MAX_CONTENT_WIDTH = 1200;
  const HORIZONTAL_PADDING = isPad ? 48 : 8;
  const contentWidth = isPad
    ? Math.min(MAX_CONTENT_WIDTH, screenWidth - HORIZONTAL_PADDING * 2)
    : screenWidth;

  const [course, setCourse] = useState<Course | null>(null);
  const [plans, setPlans] = useState<ProcessedPlan[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [webPageVisible, setWebPageVisible] = useState(false);
  const [chapters, setChapters] = useState<CourseChapter[]>([]);
  const [mcqRows, setMcqRows] = useState<MCQ[]>([]);
  const { profile, isTester, setProfile } = useStore();
  const { notify } = useNotify();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [videoUrls, setVideoUrls] = useState<{ video_id: string }[]>([]);
  const [loading, setLoading] = useState<LoadingState>({
    course: false,
    subscription: false,
    plans: false,
    chapters: false,
    videos: false,
    mcqRows: false,
    mcqsRows: false,
    resources: false,
  });
  const [loadingBookmark, setLoadingBookmark] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const tabs = [
    {
      label: "المحتوى",
      icon: (
        <Compass
          color={
            activeTab === 0
              ? getThemeColors().secondary
              : getThemeColors().text.primary
          }
          size={24}
        />
      ),
      loading: loading.chapters && loading.videos,
      content: (
        <View style={{ paddingHorizontal: HORIZONTAL_PADDING }}>
          <View
            className="pb-48 mt-md"
            style={{
              maxWidth: isPad ? contentWidth : undefined,
              alignSelf: isPad ? "center" : undefined,
              width: "100%",
            }}
          >
            {chapters?.length === 0 && <Empty message="لا يوجد محتوى متاح" />}
            {chapters?.map((chapter: CourseChapter) => {
              const viewedVideoIds = new Set(profile?.views || []);
              return (
                <View key={chapter.id}>
                  <View className="flex-row items-center gap-sm mt-md mb-sm bg-background-secondary p-sm rounded-lg">
                    <CText
                      className="text-primary-800 flex-1 text-right text-lg font-fsalbert-bold"
                      style={{ fontSize: isPad ? 20 : 18 }}
                    >
                      {chapter.title}
                    </CText>
                    <ListVideo
                      size={isPad ? 36 : 32}
                      color={getThemeColors().primary[800]}
                    />
                  </View>
                  <View className="gap-sm flex-1">
                    {(() => {
                      const chapterVideos =
                        videos?.filter(
                          (video: Video) => video.chapter === chapter.id
                        ) || [];
                      return chapterVideos.map(
                        (video: Video, index: number) => (
                          <View
                            key={video.id}
                            className="flex-row-reverse gap-sm"
                          >
                            <View className="flex-col items-center gap-sm">
                              {index === 0 ? (
                                <View className="flex-1" />
                              ) : (
                                <View
                                  className={`flex-1 border-dashed border-l-[2px] border-${viewedVideoIds.has(video.id) ? "success" : "primary-500"}`}
                                />
                              )}
                              {viewedVideoIds.has(video.id) ? (
                                <View className="w-6 h-6 bg-success rounded-full items-center justify-center">
                                  <Check
                                    size={12}
                                    color={getThemeColors().white}
                                  />
                                </View>
                              ) : (
                                <View className="w-6 h-6 bg-primary-500 rounded-full items-center justify-center">
                                  <Play
                                    size={12}
                                    color={getThemeColors().white}
                                  />
                                </View>
                              )}
                              {index === chapterVideos.length - 1 ? (
                                <View className="flex-1" />
                              ) : (
                                <View
                                  className={`flex-1 border-dashed border-l-[2px] border-${viewedVideoIds.has(video.id) ? "success" : "primary-500"}`}
                                />
                              )}
                            </View>
                            <View className="gap-sm flex-1">
                              <VideoCard
                                video={{
                                  id: video.id,
                                  title: video.title,
                                  thumbnail: (video as any).thumbnail,
                                }}
                                currentVideoId={undefined}
                                isViewed={viewedVideoIds.has(video.id)}
                                hasUrl={
                                  !!videoUrls?.find(
                                    (v: any) => v.video_id === video.id
                                  )?.video_id
                                }
                                course={id}
                                fallbackThumbnail={
                                  course?.thumbnail || undefined
                                }
                              />
                              {mcqRows
                                ?.filter((m: any) => m.video_id === video.id)
                                .map((m: any) => (
                                  <TouchableOpacity
                                    key={m.id}
                                    className="flex-row items-center gap-sm"
                                    onPress={() => {
                                      navigation.navigate("MCQPage", {
                                        MCQ: m,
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
                          </View>
                        )
                      );
                    })()}
                  </View>
                  {(() => {
                    const chapterResources =
                      resources?.filter(
                        (m: any) => m.chapter_id === chapter.id
                      ) || [];
                    return chapterResources.map((m: any, index: number) => (
                      <View key={m.id} className="flex-row-reverse gap-sm">
                        <View className="flex-col items-center gap-sm">
                          {index === 0 ? (
                            <View className="flex-1" />
                          ) : (
                            <View className="flex-1 border-dashed border-l-[2px] border-error" />
                          )}
                          <View className="w-6 h-6 bg-error rounded-full" />
                          {index === chapterResources.length - 1 ? (
                            <View className="flex-1" />
                          ) : (
                            <View className="flex-1 border-dashed border-l-[2px] border-error" />
                          )}
                        </View>
                        <ResourceCard className="flex-1 my-sm" resource={m} />
                      </View>
                    ));
                  })()}
                </View>
              );
            })}
          </View>
        </View>
      ),
    },
    {
      label: "الملحقات",
      icon: (
        <Link
          color={
            activeTab === 1
              ? getThemeColors().secondary
              : getThemeColors().text.primary
          }
          size={24}
        />
      ),
      loading: loading.resources,
      content: (
        <View style={{ paddingHorizontal: HORIZONTAL_PADDING }}>
          <View
            className="gap-md mt-md"
            style={{
              maxWidth: isPad ? contentWidth : undefined,
              alignSelf: isPad ? "center" : undefined,
              width: "100%",
            }}
          >
            {resources?.map((resource: Resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
            {resources?.length === 0 && (
              <Empty message="لا يوجد ملحقات متاحة" />
            )}
          </View>
        </View>
      ),
    },
    {
      label: "الحزم",
      icon: (
        <Package
          color={
            activeTab === 2
              ? getThemeColors().secondary
              : getThemeColors().text.primary
          }
          size={24}
        />
      ),
      loading:
        loading.plans &&
        loading.subscription &&
        loading.chapters &&
        loading.videos,
      content: (
        <View style={{ paddingHorizontal: HORIZONTAL_PADDING }}>
          <View
            className="gap-md mt-md"
            style={{
              maxWidth: isPad ? contentWidth : undefined,
              alignSelf: isPad ? "center" : undefined,
              width: "100%",
              flexDirection: isPad && plans.length > 0 ? "row" : "column",
              flexWrap: isPad ? "wrap" : "nowrap",
              gap: isPad ? 20 : 12,
            }}
          >
            {plans?.length === 0 && <Empty message="لا يوجد حزم متاحة" />}
            {plans?.map((plan: ProcessedPlan, index: number) => {
              // Calculate width accounting for gap between cards (20px gap, so subtract 20 and divide by 2)
              const planCardWidth = isPad ? (contentWidth - 20) / 2 : undefined;
              return (
                <View
                  key={plan.id}
                  className="rounded-lg bg-background-secondary overflow-hidden flex-col"
                  style={{
                    width: planCardWidth,
                    flex: isPad ? 0 : 1,
                    minHeight: isPad ? 200 : undefined,
                  }}
                >
                  <View
                    className={`justify-center flex-row items-center ${subscription?.plan_id === plan.id ? "bg-gray-900" : "bg-secondary"}`}
                    style={{
                      padding: isPad ? 24 : 16,
                      minHeight: 80,
                    }}
                  >
                    {subscription?.plan_id === plan.id ? (
                      <View className="flex-row items-center gap-xs">
                        <CheckCircleIcon
                          color={getThemeColors().success}
                          size={isPad ? 24 : 16}
                        />
                        <CText
                          className="text-success font-fsalbert-bold"
                          style={{ fontSize: isPad ? 16 : 13 }}
                        >
                          الخطة الحالية
                        </CText>
                      </View>
                    ) : (
                      <CText
                        className="text-text-dark font-fsalbert-bold"
                        style={{ fontSize: isPad ? 24 : 18 }}
                      >
                        {plan.price
                          ? `${plan.price.toLocaleString()} د.ع`
                          : "مجاني"}
                      </CText>
                    )}
                  </View>
                  <View
                    className="items-end justify-center gap-sm flex-1"
                    style={{
                      padding: isPad ? 24 : 16,
                    }}
                  >
                    <CText
                      className="text-text-primary font-fsalbert-bold mb-1"
                      style={{ fontSize: isPad ? 22 : 18 }}
                    >
                      {plan.title}
                    </CText>
                    <CText
                      className="text-text-secondary mb-1"
                      style={{ fontSize: isPad ? 16 : 14 }}
                    >
                      عدد الفصول: {plan.chapters?.length}
                    </CText>
                    <CText
                      className="text-text-secondary mb-2"
                      style={{ fontSize: isPad ? 16 : 14 }}
                    >
                      عدد الفيديوهات: {plan.videos?.length}
                    </CText>
                    <TouchableOpacity
                      onPress={() => {
                        setWebPageVisible(true);
                      }}
                      className="bg-primary-500 flex-row items-center justify-center p-sm rounded-md"
                    >
                      <CText className="text-white flex-1 text-center text-sm font-fsalbert-bold">
                        اشتراك
                      </CText>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ),
    },
    {
      label: "الاسئلة",
      icon: (
        <CircleQuestionMark
          color={
            activeTab === (isTester ? 2 : 3)
              ? getThemeColors().secondary
              : getThemeColors().text.primary
          }
          size={24}
        />
      ),
      loading: loading.mcqRows && loading.mcqsRows,
      content: (
        <View style={{ paddingHorizontal: HORIZONTAL_PADDING }}>
          <View
            className="gap-sm mt-md"
            style={{
              maxWidth: isPad ? contentWidth : undefined,
              alignSelf: isPad ? "center" : undefined,
              width: "100%",
            }}
          >
            {mcqRows?.length === 0 && <Empty message="لا يوجد اسئلة متاحة" />}
            {mcqRows?.map((mcq_item: MCQ, index: number) => (
              <MCQCard key={mcq_item.id} mcq_item={mcq_item} index={index} />
            ))}
          </View>
        </View>
      ),
    },
    {
      label: "التفاصيل",
      icon: (
        <Info
          color={
            activeTab === (isTester ? 3 : 4)
              ? getThemeColors().secondary
              : getThemeColors().text.primary
          }
          size={24}
        />
      ),
      loading: loading.course,
      content: (
        <View style={{ paddingHorizontal: HORIZONTAL_PADDING }}>
          <View
            className="gap-sm mt-md"
            style={{
              maxWidth: isPad ? contentWidth : undefined,
              alignSelf: isPad ? "center" : undefined,
              width: "100%",
            }}
          >
            <View className="flex-row-reverse items-center gap-sm">
              <View
                className="flex-1 bg-background-secondary rounded-lg justify-center items-center gap-sm"
                style={{ padding: isPad ? 16 : 12 }}
              >
                <Eye
                  size={isPad ? 28 : 24}
                  color={getThemeColors().text.primary}
                />
                <CText
                  className="text-text-primary font-fsalbert-bold mb-1"
                  style={{ fontSize: isPad ? 20 : 18 }}
                >
                  {(videos && videos.length > 0
                    ? videos.reduce(
                        (acc: number, video: any) => acc + (video.views || 0),
                        0
                      )
                    : 0
                  ).toLocaleString()}
                </CText>
              </View>
              <View
                className="flex-1 bg-background-secondary rounded-lg justify-center items-center gap-sm"
                style={{ padding: isPad ? 16 : 12 }}
              >
                <Tag
                  size={isPad ? 28 : 24}
                  color={getThemeColors().text.primary}
                />
                <CText
                  className="text-text-primary font-fsalbert-bold mb-1"
                  style={{ fontSize: isPad ? 20 : 18 }}
                >
                  {course?.category}
                </CText>
              </View>
              <View
                className="flex-1 bg-background-secondary rounded-lg justify-center items-center gap-sm"
                style={{ padding: isPad ? 16 : 12 }}
              >
                {course?.type === "مهارات" ? (
                  <Brain
                    size={isPad ? 28 : 24}
                    color={getThemeColors().text.primary}
                  />
                ) : (
                  <Book
                    size={isPad ? 28 : 24}
                    color={getThemeColors().text.primary}
                  />
                )}
                <CText
                  className="text-text-primary font-fsalbert-bold mb-1"
                  style={{ fontSize: isPad ? 20 : 18 }}
                >
                  {course?.type}
                </CText>
              </View>
            </View>
            <CText
              className="text-text-primary font-fsalbert-bold mb-1 text-right"
              style={{ fontSize: isPad ? 20 : 18 }}
            >
              الوصف
            </CText>
            <CText
              className="text-text-secondary mb-1 text-right"
              style={{ fontSize: isPad ? 16 : 14, lineHeight: isPad ? 24 : 20 }}
            >
              {course?.description}
            </CText>
            <CText
              className="text-text-secondary mb-1 text-right"
              style={{ fontSize: isPad ? 16 : 14 }}
            >
              {course?.created_at
                ? new Date(course.created_at).toLocaleDateString("ar-EG", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : ""}
            </CText>
          </View>
        </View>
      ),
    },
  ];
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();

  const fetchCourse = useCallback(async () => {
    let isMounted = true;

    // Reset all loading states to true
    setLoading({
      course: true,
      plans: true,
      chapters: true,
      videos: true,
      mcqRows: true,
      mcqsRows: true,
      subscription: true,
      resources: true,
    });

    try {
      // Fetch course data first
      const { data: courseData, error: courseError } = await supabase
        .from("courses")
        .select("*")
        .eq("id", id)
        .single();

      if (courseError) {
        console.error("Course fetch error:", courseError);
        setLoading((prev) => ({ ...prev, course: false }));
        return;
      }

      if (isMounted) {
        setCourse(courseData);
        setLoading((prev) => ({ ...prev, course: false }));
      }

      // Fetch plans data
      const { data: plansData, error: plansError } = await supabase
        .from("plans")
        .select("*")
        .eq("course_id", id);

      if (plansError) {
        console.error("Plans fetch error:", plansError);
        setLoading((prev) => ({ ...prev, plans: false }));
        return;
      }

      const planIds = plansData?.map((plan: Plan) => plan.id) || [];

      // Fetch chapters and videos in parallel for better performance
      const [chaptersResult, videosResult] = await Promise.allSettled([
        // Fetch chapters if we have plans
        planIds.length > 0
          ? supabase
              .from("chapters")
              .select("*")
              .in("plan_id", planIds)
              .order("order", { ascending: true })
          : Promise.resolve({ data: [], error: null }),
        // Fetch all videos for the course
        supabase
          .from("videos")
          .select("chapter, title, description, id, views, thumbnail")
          .eq("course", id)
          .order("created_at", { ascending: true }),
      ]);

      let chaptersData: CourseChapter[] = [];
      if (
        chaptersResult.status === "fulfilled" &&
        !chaptersResult.value.error
      ) {
        chaptersData = chaptersResult.value.data || [];
        setChapters(chaptersData);
      } else if (chaptersResult.status === "rejected") {
        console.error("Chapters fetch error:", chaptersResult.reason);
      }
      setLoading((prev) => ({ ...prev, chapters: false }));

      let videosData: Video[] = [];
      if (videosResult.status === "fulfilled" && !videosResult.value.error) {
        // Filter videos by chapters if we have chapters
        const chapterIds = chaptersData.map(
          (chapter: CourseChapter) => chapter.id
        );
        videosData =
          chapterIds.length > 0
            ? (videosResult.value.data || []).filter((video: any) =>
                chapterIds.includes(video.chapter)
              )
            : videosResult.value.data || [];
        setVideos(videosData);
        if (videosData.length > 0) {
          const { data: urlsData } = await supabase
            .from("urls")
            .select("video_id")
            .in(
              "video_id",
              videosData.map((v) => v.id)
            );
          if (urlsData) {
            setVideoUrls(urlsData);
          }
        }
      } else if (videosResult.status === "rejected") {
        console.error("Videos fetch error:", videosResult.reason);
      }
      setLoading((prev) => ({ ...prev, videos: false }));

      // Fetch MCQ data in parallel
      const [mcqResult, subscriptionResult] = await Promise.allSettled([
        // Fetch MCQ rows
        courseData?.id
          ? supabase.from("MCQ").select("*").eq("course_id", courseData.id)
          : Promise.resolve({ data: [], error: null }),
        // Fetch subscription data
        profile?.id
          ? supabase
              .from("subscriptions")
              .select("*")
              .eq("user_id", profile.id)
              .eq("course_id", id)
              .single()
          : Promise.resolve({ data: null, error: null }),
      ]);

      let mcqRowsData: MCQ[] = [];
      if (mcqResult.status === "fulfilled" && !mcqResult.value.error) {
        mcqRowsData = mcqResult.value.data || [];
        setMcqRows(mcqRowsData);
      } else if (mcqResult.status === "rejected") {
        console.error("MCQ fetch error:", mcqResult.reason);
      }
      setLoading((prev) => ({ ...prev, mcqRows: false }));

      setLoading((prev) => ({ ...prev, mcqsRows: false }));

      // Handle subscription data
      let subscriptionData: Subscription | null = null;
      if (subscriptionResult.status === "fulfilled") {
        if (
          subscriptionResult.value.error &&
          subscriptionResult.value.error.code !== "PGRST116"
        ) {
          console.error(
            "Subscription fetch error:",
            subscriptionResult.value.error
          );
        } else {
          subscriptionData = subscriptionResult.value.data;
          setSubscription(subscriptionData);
        }
      } else if (subscriptionResult.status === "rejected") {
        console.error("Subscription fetch error:", subscriptionResult.reason);
      }
      setLoading((prev) => ({ ...prev, subscription: false }));

      // Fetch plans data
      const { data: resourcesData, error: resourcesError } = await supabase
        .from("resources")
        .select("*")
        .eq("course_id", id);

      if (resourcesError) {
        console.error("Resources fetch error:", resourcesError);
        setLoading((prev) => ({ ...prev, resources: false }));
        return;
      }
      setResources(resourcesData || []);
      setLoading((prev) => ({ ...prev, resources: false }));

      // Process and set plans with included chapters and videos
      const sortedPlans = [...(plansData || [])].sort(
        (a, b) => a.price - b.price
      );
      setPlans(
        sortedPlans.map((plan: Plan, idx: number) => {
          const includedPlanIds = sortedPlans
            .slice(0, idx + 1)
            .map((p: Plan) => p.id);
          const includedChapters =
            chaptersData?.filter((chapter: CourseChapter) =>
              includedPlanIds.includes(chapter.plan_id)
            ) || [];
          const includedVideos =
            videosData?.filter((video: Video) =>
              includedChapters.some(
                (chapter: CourseChapter) => chapter.id === video.chapter
              )
            ) || [];
          return {
            id: plan.id,
            title: plan.title,
            price: plan.price,
            course_id: plan.course_id,
            chapters: includedChapters,
            videos: includedVideos,
          };
        })
      );
    } catch (error) {
      console.error("Unexpected error in fetchCourse:", error);
      // Set all loading states to false on error
      setLoading({
        course: false,
        plans: false,
        chapters: false,
        videos: false,
        mcqRows: false,
        mcqsRows: false,
        subscription: false,
        resources: false,
      });
    } finally {
      if (isMounted) {
        setRefreshing(false);
      }
    }

    return () => {
      isMounted = false;
    };
  }, [id, profile?.id]);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      if (isMounted) {
        await fetchCourse();
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [fetchCourse]);

  const handleBookmarkPress = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLoadingBookmark(true);
      if (profile?.bookmark_courses.includes(id)) {
        const { data, error } = await supabase
          .from("profiles")
          .update({
            bookmark_courses: profile?.bookmark_courses.filter(
              (course: string) => course !== id
            ),
          })
          .eq("id", profile?.id)
          .select()
          .single();
        if (error) {
          console.error(error);
          notify({
            id: Date.now(),
            title: "حدث خطأ في إزالة الدورة من المحفوظات",
            type: "error",
          });
        }
        if (data) {
          setProfile(data);
        }
      } else {
        const { data, error } = await supabase
          .from("profiles")
          .update({ bookmark_courses: [...profile?.bookmark_courses, id] })
          .eq("id", profile?.id)
          .select()
          .single();
        if (error) {
          console.error(error);
          notify({
            id: Date.now(),
            title: "حدث خطأ في إضافة الدورة إلى المحفوظات",
            type: "error",
          });
        }
        if (data) {
          setProfile(data);
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingBookmark(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 overflow-hidden">
      <TouchableOpacity
        className="absolute top-0 right-0 flex-row items-center"
        style={{
          zIndex: 1,
          marginTop: useSafeAreaInsets().top,
          padding: isPad ? 16 : 8,
          paddingRight: isPad ? HORIZONTAL_PADDING + 16 : 8,
        }}
        onPress={() => navigation.goBack()}
      >
        <CText
          className="text-text-primary text-right font-fsalbert-bold"
          style={{ fontSize: isPad ? 20 : 18 }}
        >
          عودة
        </CText>
        <ChevronRight
          size={isPad ? 28 : 24}
          color={getThemeColors().text.primary}
        />
      </TouchableOpacity>
      <ParallaxScrollView
        headerImage={
          <View className="relative w-full aspect-video">
            <Image
              source={{ uri: course?.thumbnail }}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{ width: "100%", height: "100%" }}
            />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.5)"]}
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: "100%",
                opacity: 0.5,
              }}
            />
          </View>
        }
        headerBackgroundColor={{
          dark: getThemeColors().background.secondary,
          light: getThemeColors().background.secondary,
        }}
        headerContent={
          <View
            className="relative flex-1 flex-row self-stretch items-end justify-between"
            style={{
              padding: isPad ? 24 : 8,
              paddingHorizontal: isPad ? HORIZONTAL_PADDING + 24 : 8,
            }}
          >
            <TouchableOpacity
              className={`rounded-lg p-sm flex-row items-center ${profile?.bookmark_courses.includes(id) ? "bg-secondary" : "bg-background-secondary"}`}
              onPress={handleBookmarkPress}
            >
              {loadingBookmark ? (
                <ActivityIndicator
                  size="small"
                  color={getThemeColors().black}
                />
              ) : profile?.bookmark_courses.includes(id) ? (
                <BookmarkCheck
                  size={isPad ? 28 : 24}
                  color={getThemeColors().black}
                />
              ) : (
                <Bookmark
                  size={isPad ? 28 : 24}
                  color={getThemeColors().text.primary}
                />
              )}
              <CText
                className={`mx-sm text-right font-fsalbert-bold ${profile?.bookmark_courses.includes(id) ? "text-black" : "text-text-primary"}`}
                style={{ fontSize: isPad ? 18 : 16 }}
              >
                {profile?.bookmark_courses.includes(id) ? "محفوظ" : "حفظ"}
              </CText>
            </TouchableOpacity>
            {!isTester && (
              <TouchableOpacity
                className="bg-background-secondary rounded-lg p-sm flex-row items-center"
                onPress={() =>
                  setActiveTab(
                    tabs.findIndex(
                      (tab: { label: string }) => tab.label === "الحزم"
                    )
                  )
                }
              >
                <CText
                  className={`mx-sm text-right font-fsalbert-bold ${profile?.subscription ? "text-black" : "text-text-primary"}`}
                  style={{ fontSize: isPad ? 18 : 16 }}
                >
                  {subscription ? "مشترك" : "غير مشترك"}
                </CText>
                {subscription ? (
                  <CheckCircle
                    size={isPad ? 28 : 24}
                    color={getThemeColors().black}
                  />
                ) : (
                  <Lock
                    size={isPad ? 28 : 24}
                    color={getThemeColors().text.primary}
                  />
                )}
              </TouchableOpacity>
            )}
          </View>
        }
      >
        <View
          className="flex flex-colum gap-md bg-background-primary mt-md"
          style={{ paddingHorizontal: HORIZONTAL_PADDING }}
        >
          <View
            style={{
              maxWidth: isPad ? contentWidth : undefined,
              alignSelf: isPad ? "center" : undefined,
              width: "100%",
            }}
          >
            <View className="flex-row items-center justify-between gap-sm">
              {profile?.views?.filter((view: string) =>
                videos?.map((video: Video) => video.id).includes(view)
              ).length !== videos?.length ? (
                <CircleProgress
                  stroke={getThemeColors().primary[500]}
                  size={isPad ? 28 : 24}
                  progress={
                    profile?.views?.filter((view: string) =>
                      videos?.map((video: Video) => video.id).includes(view)
                    ).length / (videos?.length || 1)
                  }
                />
              ) : (
                <CheckCircleIcon
                  size={isPad ? 28 : 24}
                  color={getThemeColors().success}
                />
              )}
              <CText
                className="text-text-secondary text-right font-fsalbert-bold"
                style={{ fontSize: isPad ? 15 : 13 }}
              >
                {
                  profile?.views?.filter((view: string) =>
                    videos?.map((video: Video) => video.id).includes(view)
                  ).length
                }
                \{videos?.length}
              </CText>
              <CText
                className="text-text-primary flex-1 text-right font-fsalbert-bold"
                style={{ fontSize: isPad ? 22 : 18 }}
              >
                {course?.title}
              </CText>
            </View>
            <View className="flex-row items-center gap-md justify-end">
              <View className="flex-row justify-center items-center gap-sm">
                <CText className="text-text-secondary text-sm font-fsalbert">
                  {course?.category}
                </CText>
                <Tag size={16} color={getThemeColors().text.secondary} />
              </View>
              {course?.type && (
                <View className="flex-row justify-center items-center gap-sm">
                  <CText
                    className={`text-sm font-fsalbert ${course?.type === "أكاديمي" ? "text-secondary" : "text-primary-500"}`}
                  >
                    {course?.type}
                  </CText>
                  {course?.type === "أكاديمي" && (
                    <BookOpen size={16} color={getThemeColors().secondary} />
                  )}
                  {course?.type === "مهارات" && (
                    <Brain size={16} color={getThemeColors().primary[500]} />
                  )}
                </View>
              )}
            </View>
            <Tabs
              tabs={tabs.filter((tab) => !isTester || tab.label !== "الحزم")}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          </View>
        </View>
      </ParallaxScrollView>
      <WebPage
        title="الاشتراك"
        visible={webPageVisible}
        setVisible={setWebPageVisible}
        className="bg-primary-800"
        titleClassName="text-white font-fsalbert-bold text-xl"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 16 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center justify-center my-3xl">
            <Lerno size={100} color="#FFFFFF" />
          </View>
          <View className="gap-sm">
            <CText className="text-white text-xl text-center font-fsalbert-bold">
              اشترك في دورة {course?.title}
            </CText>
            <CText className="text-white/80 text-base text-center font-fsalbert">
              للاشتراك في هذه الدورة، يمكنك التواصل معنا من خلال القنوات
              التالية:
            </CText>
          </View>

          <View className="gap-md mt-md">
            <TouchableOpacity
              onPress={() => {
                const url = `https://t.me/Lerno_regs`;
                Linking.openURL(url).catch((err) => {
                  console.error("Failed to open Telegram:", err);
                });
              }}
              className="flex-row-reverse items-center gap-md bg-white/10 p-md rounded-lg"
            >
              <TelegramIcon size={40} color="#FFFFFF" />
              <View className="flex-1 gap-xs">
                <CText className="text-white text-right text-lg font-fsalbert-bold">
                  تيليجرام
                </CText>
                <CText className="text-white/70 text-right text-sm font-fsalbert">
                  https://t.me/Lerno_regs
                </CText>
              </View>
              <ChevronLeft size={24} color="#FFFFFF" />
              <TouchableOpacity
                onPress={async () => {
                  await Clipboard.setStringAsync("https://t.me/Lerno_regs");
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  notify({
                    id: Date.now(),
                    title: "تم نسخ الرابط",
                    type: "success",
                  });
                }}
                className="bg-white/10 p-md rounded-lg"
              >
                <Copy size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </WebPage>
    </SafeAreaView>
  );
}
