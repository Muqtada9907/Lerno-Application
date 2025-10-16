import { BookMarkIcon } from "@/assets/custom-icons";
import Button from "@/components/Button";
import MCQCard from "@/components/Cards/MCQCard";
import Chapter from "@/components/Chapter";
import CircleProgress from "@/components/CircleProgress";
import Empty from "@/components/Empty";
import { useNotify } from "@/components/Notifys";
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
  Brain,
  CheckCircleIcon,
  CircleQuestionMark,
  Compass,
  Eye,
  Info,
  Lock,
  Package,
  Play,
  Tag
} from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
}

export default function CoursePage() {
  const route = useRoute();
  const { id } = route.params as { id: string };
  const [course, setCourse] = useState<Course | null>(null);
  const [plans, setPlans] = useState<ProcessedPlan[]>([]);
  const [webPageVisible, setWebPageVisible] = useState(false)
  const [chapters, setChapters] = useState<CourseChapter[]>([]);
  const [mcqRows, setMcqRows] = useState<MCQ[]>([]);
  const [mcqsRows, setMcqsRows] = useState<MCQOption[]>([]);
  const { profile, isTester, theme, setProfile } = useStore();
  const { notify } = useNotify();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState<LoadingState>({
    course: false,
    subscription: false,
    plans: false,
    chapters: false,
    videos: false,
    mcqRows: false,
    mcqsRows: false,
  });
  const [loadingBookmark, setLoadingBookmark] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const tabs = [
    {
      label: "الحزم",
      icon: <Package color={getThemeColors().text.primary} size={24} />,
      loading: loading.plans && loading.subscription && loading.chapters && loading.videos,
      content: (
        <View className="m-md gap-md">
          {plans?.length === 0 && (
            <Empty message="لا يوجد حزم متاحة" />
          )}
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
                      <Text className="text-success text-sm font-bold">
                        الخطة الحالية
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-text-dark text-lg font-bold">
                      {plan.price
                        ? `${plan.price.toLocaleString()} د.ع`
                        : "مجاني"}
                    </Text>
                  )}
                </View>
                <View className="p-4 items-end justify-center gap-sm">
                  <Text className="text-text-primary text-lg font-bold mb-1">
                    {plan.title}
                  </Text>
                  <Text className="text-text-secondary mb-1">
                    عدد الفصول: {plan.chapters?.length}
                  </Text>
                  <Text className="text-text-secondary">
                    عدد الفيديوهات: {plan.videos?.length}
                  </Text>
                  <Button
                    title="اشتراك"
                    variant="outlined"
                    color={getThemeColors().primary[800]}
                    onPress={() => {
                      setWebPageVisible(true)
                    }}
                    size="small"
                    disabled={subscription?.plan_id === plan.id}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ),
    },
    {
      label: "المحتوى",
      icon: <Compass color={getThemeColors().text.primary} size={24} />,
      loading: loading.chapters && loading.videos,
      content: (
        <View className="mx-md pb-48">
          {chapters?.length === 0 && (
            <Empty message="لا يوجد محتوى متاح" />
          )}
          {chapters?.map((chapter: CourseChapter) => (
            <Chapter
              key={chapter.id}
              title={chapter.title}
              items={videos?.filter(
                (video: Video) => video.chapter === chapter.id
              ).map((video: Video) => ({
                id: video.id,
                title: video.title,
              }))}
            />
          ))}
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
        <View className="m-md gap-md">
          {mcqRows?.length === 0 && (
            <Empty message="لا يوجد اسئلة متاحة" />
          )}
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
              <Text className="text-text-primary text-lg font-bold mb-1">
                {(
                  videos && videos.length > 0
                    ? videos.reduce((acc: number, video: any) => acc + (video.views || 0), 0)
                    : 0
                ).toLocaleString()}
              </Text>
            </View>
            <View className="flex-1 bg-background-secondary rounded-lg p-sm justify-center items-center gap-sm">
              <Tag size={24} color={getThemeColors().text.primary} />
              <Text className="text-text-primary text-lg font-bold mb-1">
                {course?.category}
              </Text>
            </View>
            <View className="flex-1 bg-background-secondary rounded-lg p-sm justify-center items-center gap-sm">
              {course?.type === "مهارات" ? (
                <Brain size={24} color={getThemeColors().text.primary} />
              ) : (
                <Book size={24} color={getThemeColors().text.primary} />
              )}
              <Text className="text-text-primary text-lg font-bold mb-1">
                {course?.type}
              </Text>
            </View>
          </View>
          <Text className="text-text-primary text-lg font-bold mb-1 text-right">
            الوصف
          </Text>
          <Text className="text-text-secondary text-md mb-1 text-right">
            {course?.description}
          </Text>
          <Text className="text-text-secondary text-md mb-1 text-right">
            {course?.created_at
              ? new Date(course.created_at).toLocaleDateString("ar-EG", {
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
    });

    try {
      // Fetch course data first
      const { data: courseData, error: courseError } = await supabase
        .from("courses")
        .select("*")
        .eq("id", id)
        .single();

      if (courseError) {
        console.error('Course fetch error:', courseError);
        setLoading(prev => ({ ...prev, course: false }));
        return;
      }

      if (isMounted) {
        setCourse(courseData);
        setLoading(prev => ({ ...prev, course: false }));
      }

      // Fetch plans data
      const { data: plansData, error: plansError } = await supabase
        .from("plans")
        .select("*")
        .eq("course_id", id);

      if (plansError) {
        console.error('Plans fetch error:', plansError);
        setLoading(prev => ({ ...prev, plans: false }));
        return;
      }

      const planIds = plansData?.map((plan) => plan.id) || [];

      // Fetch chapters and videos in parallel for better performance
      const [chaptersResult, videosResult] = await Promise.allSettled([
        // Fetch chapters if we have plans
        planIds.length > 0 ? supabase
          .from("chapters")
          .select("*")
          .in("plan_id", planIds)
          .order("order", { ascending: true }) : Promise.resolve({ data: [], error: null }),
        // Fetch all videos for the course
        supabase
          .from("videos")
          .select("chapter, title, description, id, views")
          .eq("course", id)
          .order("created_at", { ascending: true })
      ]);

      let chaptersData: CourseChapter[] = [];
      if (chaptersResult.status === 'fulfilled' && !chaptersResult.value.error) {
        chaptersData = chaptersResult.value.data || [];
        setChapters(chaptersData);
      } else if (chaptersResult.status === 'rejected') {
        console.error('Chapters fetch error:', chaptersResult.reason);
      }
      setLoading(prev => ({ ...prev, chapters: false }));

      let videosData: Video[] = [];
      if (videosResult.status === 'fulfilled' && !videosResult.value.error) {
        // Filter videos by chapters if we have chapters
        const chapterIds = chaptersData.map((chapter: CourseChapter) => chapter.id);
        videosData = chapterIds.length > 0 
          ? (videosResult.value.data || []).filter((video: any) => chapterIds.includes(video.chapter))
          : videosResult.value.data || [];
        setVideos(videosData);
      } else if (videosResult.status === 'rejected') {
        console.error('Videos fetch error:', videosResult.reason);
      }
      setLoading(prev => ({ ...prev, videos: false }));

      // Fetch MCQ data in parallel
      const [mcqResult, subscriptionResult] = await Promise.allSettled([
        // Fetch MCQ rows
        courseData?.id ? supabase
          .from("MCQ")
          .select("*")
          .eq("course_id", courseData.id) : Promise.resolve({ data: [], error: null }),
        // Fetch subscription data
        profile?.id ? supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", profile.id)
          .eq("course_id", id)
          .single() : Promise.resolve({ data: null, error: null })
      ]);

      let mcqRowsData: MCQ[] = [];
      if (mcqResult.status === 'fulfilled' && !mcqResult.value.error) {
        mcqRowsData = mcqResult.value.data || [];
        setMcqRows(mcqRowsData);
      } else if (mcqResult.status === 'rejected') {
        console.error('MCQ fetch error:', mcqResult.reason);
      }
      setLoading(prev => ({ ...prev, mcqRows: false }));

      // Fetch MCQ options if we have MCQ rows
      let mcqsRowsData: MCQOption[] = [];
      if (mcqRowsData.length > 0) {
        const mcqIds = mcqRowsData.map((mcq: MCQ) => mcq.id);
        const { data: mcqsRows, error: mcqsRowsError } = await supabase
          .from("MCQs")
          .select("*")
          .in("MCQ_id", mcqIds);

        if (mcqsRowsError) {
          console.error('MCQ options fetch error:', mcqsRowsError);
        } else {
          mcqsRowsData = mcqsRows || [];
          setMcqsRows(mcqsRowsData);
        }
      }
      setLoading(prev => ({ ...prev, mcqsRows: false }));

      // Handle subscription data
      let subscriptionData: Subscription | null = null;
      if (subscriptionResult.status === 'fulfilled') {
        if (subscriptionResult.value.error && subscriptionResult.value.error.code !== "PGRST116") {
          console.error('Subscription fetch error:', subscriptionResult.value.error);
        } else {
          subscriptionData = subscriptionResult.value.data;
          setSubscription(subscriptionData);
        }
      } else if (subscriptionResult.status === 'rejected') {
        console.error('Subscription fetch error:', subscriptionResult.reason);
      }
      setLoading(prev => ({ ...prev, subscription: false }));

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
      console.error('Unexpected error in fetchCourse:', error);
      // Set all loading states to false on error
      setLoading({
        course: false,
        plans: false,
        chapters: false,
        videos: false,
        mcqRows: false,
        mcqsRows: false,
        subscription: false,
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
            type: "error"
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
            type: "error"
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
    <SafeAreaView edges={["bottom"]} className="flex-1 overflow-hidden">
      <ScrollView
        className="flex-1 overflow-visible"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setRefreshing(true);
              fetchCourse();
            }}
          />
        }
      >
        {loading.course ? (
          <View className="items-end gap-md">
            <View className="w-full aspect-video bg-gray-500" />
            <View className="w-3/4 h-4 bg-gray-500 rounded-lg mx-md" />
            <View className="w-1/3 h-4 bg-gray-500 rounded-lg mx-md" />
          </View>
        ) : (
          <View className="flex flex-colum gap-md">
            <Image
              source={{ uri: course?.thumbnail }}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{ width: "100%", aspectRatio: 16 / 9}}
            />
            <View className="flex-row items-center justify-between gap-sm mx-md">
              {!isTester && (
                <View className="flex-row items-center justify-end gap-sm bg-background-secondary p-sm rounded-full">
                  {subscription ? (
                    <CheckCircleIcon
                      color={getThemeColors().success}
                      size={16}
                    />
                  ) : (
                    <Lock color={getThemeColors().text.primary} size={16} />
                  )}
                  <Text className="text-text-primary text-right">
                    {subscription ? "مشترك" : "غير مشترك"}
                  </Text>
                </View>
              )}
              <Text className="text-text-primary flex-1 text-right text-2xl font-bold">
                {course?.title}
              </Text>
            </View>
            <View className="flex-row-reverse items-center gap-sm mx-md">
              <View className="items-center flex-row-reverse h-full flex-1 gap-md p-md rounded-lg bg-background-secondary">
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
                <Text className="text-text-primary text-right text-sm font-bold">
                  اكملت{" "}
                  {
                    profile?.views?.filter((view: string) =>
                      videos?.map((video: Video) => video.id).includes(view)
                    ).length
                  }{" "}
                  من {videos?.length} فيديو
                </Text>
              </View>
              <Pressable
              className="items-center flex-row-reverse gap-sm p-md rounded-lg bg-background-secondary"
              onPress={handleBookmarkPress}
              >
                {loadingBookmark ? (
                  <ActivityIndicator size="small" color={getThemeColors().text.primary} />
                ) : (
                  <BookMarkIcon
                    filled={profile?.bookmark_courses.includes(id)}
                    color={
                      profile?.bookmark_courses.includes(id)
                        ? getThemeColors().secondary
                        : getThemeColors().text.primary
                    }
                  />
                )}
                <Text className="text-text-primary text-sm font-bold">
                  مفضلة
                </Text>
              </Pressable>
            </View>
            <Tabs
              tabs={tabs.filter((tab) => !isTester || tab.label !== "الحزم")}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          </View>
        )}
      </ScrollView>
      <View className="relative">
        {theme === "dark" && (
          <LinearGradient
            colors={["transparent", getThemeColors().background.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 200,
              pointerEvents: "none",
            }}
          />
        )}
        {videos?.length > 0 && (
          <Button
            title={videos[0].title || "مشاهدة"}
            className="m-sm"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("WatchPage", { id: videos[0].id });
            }}
            color={getThemeColors().primary[800]}
            contentColor={getThemeColors().white}
            rightIcon={<Play color={getThemeColors().white} size={24} />}
          />
        )}
      </View>
      <WebPage
        title="سياسة الخصوصية وشروط الاستخدام"
        url="https://lerno.academy/subscribe"
        visible={webPageVisible}
        setVisible={setWebPageVisible}
      />
    </SafeAreaView>
  );
}
