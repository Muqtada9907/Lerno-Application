import { Play, QuestionMarkIcon } from "@/assets/custom-icons";
import Button from "@/components/Button";
import MCQCard from "@/components/Cards/MCQCard";
import ResourceCard, { Resource } from "@/components/Cards/Resource_Card";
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
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  Book,
  Bookmark,
  BookmarkCheck,
  Brain,
  CheckCircle,
  CheckCircleIcon,
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  Compass,
  Eye,
  Info,
  Link,
  ListVideo,
  Lock,
  Package,
  Tag
} from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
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
  const [course, setCourse] = useState<Course | null>(null);
  const [plans, setPlans] = useState<ProcessedPlan[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [webPageVisible, setWebPageVisible] = useState(false);
  const [chapters, setChapters] = useState<CourseChapter[]>([]);
  const [mcqRows, setMcqRows] = useState<MCQ[]>([]);
  const [mcqsRows, setMcqsRows] = useState<MCQOption[]>([]);
  const { profile, isTester, theme, setProfile } = useStore();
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
      icon: <Compass color={getThemeColors().text.primary} size={24} />,
      loading: loading.chapters && loading.videos,
      content: (
        <View className="mx-md pb-48 mt-md">
          {chapters?.length === 0 && <Empty message="لا يوجد محتوى متاح" />}
          {chapters?.map((chapter: CourseChapter) => (
            <View key={chapter.id}>
              <View className="flex-row items-center gap-sm mb-md">
                <CText className="text-primary-800 flex-1 text-right text-lg font-fsalbert-bold">
                  {chapter.title}
                </CText>
                <ListVideo size={32} color={getThemeColors().primary[800]} />
              </View>

              <View className="gap-sm">
                {videos
                  ?.filter((video: Video) => video.chapter === chapter.id)
                  .map((video: Video) => (
                    <View key={video.id} className="gap-sm">
                      <TouchableOpacity
                        className={`p-md rounded-lg flex-row items-center gap-sm ${profile?.views?.includes(video.id)
                          ? "bg-green-100"
                          : "bg-background-secondary"
                          }`}
                        onPress={() => {
                          if (
                            videoUrls?.find((v: any) => v.video_id === video.id)
                              ?.video_id
                          ) {
                            navigation.navigate("WatchPage", {
                              id: video.id,
                              course: id,
                            });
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
                          className={`text-text-${profile?.views?.includes(video.id) ? "dark" : "primary"
                            } flex-1 text-right text-md font-fsalbert`}
                        >
                          {video.title}
                        </CText>
                        <Play size={24} color={getThemeColors().text.dark} />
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
                                MCQs: mcqsRows.filter(
                                  (mcq: any) => mcq.MCQ_id === m.id
                                ),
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
      ),
    },
    {
      label: "الملحقات",
      icon: <Link color={getThemeColors().text.primary} size={24} />,
      loading: loading.resources,
      content: (
        <View className="m-md gap-md">
          <View className="gap-md">
            {resources?.map((resource: Resource) => (
              <ResourceCard key={resource.id} resource={resource} videoTitle={videos?.find((video: Video) => video.id === resource.video_id)?.title || ""} />
            ))}
            {resources?.length === 0 && <Empty message="لا يوجد ملحقات متاحة" />}
          </View>
        </View>
      ),
    },
    {
      label: "الحزم",
      icon: <Package color={getThemeColors().text.primary} size={24} />,
      loading:
        loading.plans &&
        loading.subscription &&
        loading.chapters &&
        loading.videos,
      content: (
        <View className="m-md gap-md">
          {plans?.length === 0 && <Empty message="لا يوجد حزم متاحة" />}
          {plans?.map((plan) => {
            return (
              <View
                key={plan.id}
                className="flex-row items-center rounded-lg bg-background-secondary overflow-hidden"
              >
                <View
                  className={`justify-center flex-row p-4 flex-1 h-full items-center ${subscription?.plan_id === plan.id ? "bg-gray-900" : "bg-secondary"}`}
                >
                  {subscription?.plan_id === plan.id ? (
                    <View className="flex-row items-center gap-xs mt-1">
                      <CheckCircleIcon
                        color={getThemeColors().success}
                        size={16}
                      />
                      <CText className="text-success text-sm font-fsalbert-bold">
                        الخطة الحالية
                      </CText>
                    </View>
                  ) : (
                    <CText className="text-text-dark text-lg font-fsalbert-bold">
                      {plan.price
                        ? `${plan.price.toLocaleString()} د.ع`
                        : "مجاني"}
                    </CText>
                  )}
                </View>
                <View className="p-4 items-end justify-center gap-sm">
                  <CText className="text-text-primary text-lg font-fsalbert-bold mb-1">
                    {plan.title}
                  </CText>
                  <CText className="text-text-secondary mb-1">
                    عدد الفصول: {plan.chapters?.length}
                  </CText>
                  <CText className="text-text-secondary">
                    عدد الفيديوهات: {plan.videos?.length}
                  </CText>
                  <Button
                    title="اشتراك"
                    variant="outlined"
                    color={getThemeColors().primary[800]}
                    onPress={() => {
                      setWebPageVisible(true);
                    }}
                    size="small"
                  />
                </View>
              </View>
            );
          })}
        </View>
      ),
    },
    {
      label: "الاسئلة",
      icon: (
        <CircleQuestionMark color={getThemeColors().text.primary} size={24} />
      ),
      loading: loading.mcqRows && loading.mcqsRows,
      content: (
        <View className="m-md gap-sm">
          {mcqRows?.length === 0 && <Empty message="لا يوجد اسئلة متاحة" />}
          {mcqRows?.map((mcq_item: MCQ, index: number) => (
            <MCQCard
              key={mcq_item.id}
              mcq_item={mcq_item}
              mcqsRows={mcqsRows?.filter(
                (mcq: MCQOption) => mcq.MCQ_id === mcq_item.id
              )}
              index={index}
            />
          ))}
        </View>
      ),
    },
    {
      label: "التفاصيل",
      icon: <Info color={getThemeColors().text.primary} size={24} />,
      loading: loading.course,
      content: (
        <View className="m-md gap-sm">
          <View className="flex-row-reverse items-center gap-sm">
            <View className="flex-1 bg-background-secondary rounded-lg p-sm justify-center items-center gap-sm">
              <Eye size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary text-lg font-fsalbert-bold mb-1">
                {(videos && videos.length > 0
                  ? videos.reduce(
                    (acc: number, video: any) => acc + (video.views || 0),
                    0
                  )
                  : 0
                ).toLocaleString()}
              </CText>
            </View>
            <View className="flex-1 bg-background-secondary rounded-lg p-sm justify-center items-center gap-sm">
              <Tag size={24} color={getThemeColors().text.primary} />
              <CText className="text-text-primary text-lg font-fsalbert-bold mb-1">
                {course?.category}
              </CText>
            </View>
            <View className="flex-1 bg-background-secondary rounded-lg p-sm justify-center items-center gap-sm">
              {course?.type === "مهارات" ? (
                <Brain size={24} color={getThemeColors().text.primary} />
              ) : (
                <Book size={24} color={getThemeColors().text.primary} />
              )}
              <CText className="text-text-primary text-lg font-fsalbert-bold mb-1">
                {course?.type}
              </CText>
            </View>
          </View>
          <CText className="text-text-primary text-lg font-fsalbert-bold mb-1 text-right">
            الوصف
          </CText>
          <CText className="text-text-secondary text-md mb-1 text-right">
            {course?.description}
          </CText>
          <CText className="text-text-secondary text-md mb-1 text-right">
            {course?.created_at
              ? new Date(course.created_at).toLocaleDateString("ar-EG", {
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

      const planIds = plansData?.map((plan) => plan.id) || [];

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
          .select("chapter, title, description, id, views")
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

      // Fetch MCQ options if we have MCQ rows
      let mcqsRowsData: MCQOption[] = [];
      if (mcqRowsData.length > 0) {
        const mcqIds = mcqRowsData.map((mcq: MCQ) => mcq.id);
        const { data: mcqsRows, error: mcqsRowsError } = await supabase
          .from("MCQs")
          .select("*")
          .in("MCQ_id", mcqIds);

        if (mcqsRowsError) {
          console.error("MCQ options fetch error:", mcqsRowsError);
        } else {
          mcqsRowsData = mcqsRows || [];
          setMcqsRows(mcqsRowsData);
        }
      }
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
    <SafeAreaView className="flex-1 overflow-hidden">
      <TouchableOpacity className="absolute top-0 right-0 p-xs flex-row items-center" style={{ zIndex: 1, marginTop: useSafeAreaInsets().top }} onPress={() => navigation.goBack()}>
        <CText className="text-text-primary text-right text-lg font-fsalbert-bold">
          عودة
        </CText>
        <ChevronRight size={24} color={getThemeColors().text.primary} />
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
          <View className="relative flex-1 flex-row self-stretch p-xs items-end justify-between">
            <TouchableOpacity className={`p-xs rounded-lg flex-row items-center ${profile?.bookmark_courses.includes(id) ? "bg-secondary" : "bg-background-secondary"}`} onPress={handleBookmarkPress}>
              {loadingBookmark ? <ActivityIndicator size="small" color={getThemeColors().black} /> : profile?.bookmark_courses.includes(id) ? (
                <BookmarkCheck size={24} color={getThemeColors().black} />
              ) : (
                <Bookmark size={24} color={getThemeColors().text.primary} />
              )}
              <CText className={`mx-sm text-right text-lg font-fsalbert-bold ${profile?.bookmark_courses.includes(id) ? "text-black" : "text-text-primary"}`}>
                {profile?.bookmark_courses.includes(id) ? "محفوظ" : "حفظ"}
              </CText>
            </TouchableOpacity>
            {!isTester && (
              <TouchableOpacity className="p-xs bg-background-secondary rounded-lg flex-row items-center" onPress={() => setActiveTab(tabs.findIndex((tab: { label: string }) => tab.label === "الحزم"))}>
                <CText className={`mx-sm text-right text-lg font-fsalbert-bold ${profile?.subscription ? "text-black" : "text-text-primary"}`}>
                  {subscription ? "مشترك" : "غير مشترك"}
                </CText>
                {subscription ? <CheckCircle size={24} color={getThemeColors().black} /> : <CheckCircle size={24} color={getThemeColors().text.primary} />}
              </TouchableOpacity>
            )}
          </View>
        }
      >
        <View className="flex flex-colum gap-md bg-background-primary mt-md">
          <View className="flex-row items-center justify-between gap-sm mx-md">
            {profile?.views?.filter((view: string) =>
              videos?.map((video: Video) => video.id).includes(view)
            ).length !== videos?.length ? (
              <CircleProgress
                stroke={getThemeColors().primary[500]}
                size={24}
                progress={
                  profile?.views?.filter((view: string) =>
                    videos?.map((video: Video) => video.id).includes(view)
                  ).length / (videos?.length || 1)
                }
              />
            ) : (
              <CheckCircleIcon size={24} color={getThemeColors().success} />
            )}
            <CText className="text-text-secondary text-right text-sm font-fsalbert-bold">
              {
                profile?.views?.filter((view: string) =>
                  videos?.map((video: Video) => video.id).includes(view)
                ).length
              }
              \{videos?.length}
            </CText>
            <CText className="text-text-primary flex-1 text-right text-lg font-fsalbert-bold">
              {course?.title}
            </CText>
          </View>
          <Tabs
            tabs={tabs.filter((tab) => !isTester || tab.label !== "الحزم")}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
        </View>
      </ParallaxScrollView>
      <WebPage
        title="الاشتراك"
        url="https://lerno.academy/subscribe"
        visible={webPageVisible}
        setVisible={setWebPageVisible}
      />
    </SafeAreaView>
  );
}
