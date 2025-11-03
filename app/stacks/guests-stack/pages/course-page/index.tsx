import Button from "@/components/Button";
import Chapter from "@/components/Chapter";
import CText from "@/components/CustomTextCom";
import Empty from "@/components/Empty";
import Tabs from "@/components/Tabs";
import { supabase } from "@/hooks/supabase";
import { getThemeColors } from "@/theme";
import {
  NavigationProp,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import {
  Book,
  Brain,
  ChevronLeft,
  Compass,
  Eye,
  Info,
  Tag
} from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GuestStackParamList } from "../../index";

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

interface LoadingState {
  course: boolean;
  chapters: boolean;
  videos: boolean;
}

export default function CoursePage() {
  const route = useRoute();
  const { id } = route.params as { id: string };
  const [course, setCourse] = useState<Course | null>(null);
  const [chapters, setChapters] = useState<CourseChapter[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState<LoadingState>({
    course: false,
    chapters: false,
    videos: false,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const tabs = [
    {
      label: "المحتوى",
      icon: <Compass color={getThemeColors().text.primary} size={24} />,
      loading: loading.chapters && loading.videos,
      content: (
        <View className="mx-md pb-48">
          {chapters?.length === 0 && <Empty message="لا يوجد محتوى متاح" />}
          {chapters?.map((chapter: CourseChapter) => (
            <Chapter
              key={chapter.id}
              title={chapter.title}
              items={videos
                ?.filter((video: Video) => video.chapter === chapter.id)
                .map((video: Video) => ({
                  id: video.id,
                  title: video.title,
                }))}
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
  const navigation = useNavigation<NavigationProp<GuestStackParamList>>();

  const fetchCourse = useCallback(async () => {
    let isMounted = true;

    setLoading({
      course: true,
      chapters: true,
      videos: true,
    });

    try {
      // Fetch course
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

      // Fetch plans to get the chapters from them
      // The plan(s) for this course
      const { data: plansData, error: plansError } = await supabase
        .from("plans")
        .select("id")
        .eq("course_id", id);

      let planIds: string[] = [];
      if (plansError) {
        console.error("Plans fetch error:", plansError);
        setChapters([]);
        setLoading((prev) => ({ ...prev, chapters: false }));
      } else {
        planIds = (plansData || []).map((plan: { id: string }) => plan.id);
      }

      let chaptersData: CourseChapter[] = [];
      let chaptersError: any = null;

      if (planIds.length === 0) {
        chaptersData = [];
      } else {
        // Fetch chapters belonging to these plan(s)
        const { data, error } = await supabase
          .from("chapters")
          .select("*")
          .in("plan_id", planIds)
          .order("order", { ascending: true });

        chaptersData = data || [];
        chaptersError = error;
      }

      if (chaptersError) {
        console.error("Chapters fetch error:", chaptersError);
        setChapters([]);
        setLoading((prev) => ({ ...prev, chapters: false }));
      } else {
        setChapters(chaptersData);
        setLoading((prev) => ({ ...prev, chapters: false }));
      }

      // Fetch videos next
      const { data: videosData, error: videosError } = await supabase
        .from("videos")
        .select("chapter, title, description, id, views")
        .eq("course", id)
        .order("created_at", { ascending: true });

      if (videosError) {
        console.error("Videos fetch error:", videosError);
        setVideos([]);
        setLoading((prev) => ({ ...prev, videos: false }));
      } else {
        // Only include videos whose chapters exist
        const validVideos = (videosData || []).filter((video: Video) =>
          (chaptersData || []).some((chapter: CourseChapter) => chapter.id === video.chapter)
        );
        setVideos(validVideos);
        setLoading((prev) => ({ ...prev, videos: false }));
      }

    } catch (error) {
      console.error("Unexpected error in fetchCourse:", error);
    }
  }, [id]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  return (
    <SafeAreaView className="flex-1 overflow-hidden">
      <View className="p-md items-start">
        <Button
          title="عودة"
          color="transparent"
          leftIcon={<ChevronLeft color={getThemeColors().text.primary} />}
          onPress={() => navigation.goBack()}
          size="small"
        />
      </View>
      <ScrollView
        className="flex-1"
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
          <View className="gap-md">
            <View className="aspect-video rounded-xl mx-sm bg-gray-500" />
            <View className="w-3/4 h-4 bg-gray-500 rounded-lg mx-md" />
            <View className="w-1/3 h-4 bg-gray-500 rounded-lg mx-md" />
          </View>
        ) : (
          <View className="flex flex-colum gap-md">
            <View className="aspect-video mx-sm relative"
            >
              <Image
                source={{ uri: course?.thumbnail }}
                cachePolicy="memory-disk"
                contentFit="cover"
                style={{ width: "100%", height: "100%", borderRadius: 24 }}
              />
            </View>
            <View className="flex-row items-center justify-between gap-sm mx-md">
              <CText className="text-text-primary flex-1 text-right text-lg font-fsalbert-bold">
                {course?.title}
              </CText>
            </View>
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
