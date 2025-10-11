import Button from "@/components/Button";
import Chapter from "@/components/Chapter";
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
import { Book, Brain, Compass, Eye, Info, Tag } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GuestStackParamList } from "../../index";

export default function CoursePage() {
  const route = useRoute();
  const { id } = route.params as { id: string };
  const [course, setCourse] = useState<any>(null);
  const [chapters, setChapters] = useState<any>(null);
  const [videos, setVideos] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const tabs = [
    {
      label: "المحتوى",
      icon: <Compass color={getThemeColors().text.primary} size={24} />,
      content: (
        <View className="mx-md">
          {chapters?.map((chapter: any) => (
            <Chapter
              key={chapter.id}
              title={chapter.title}
              items={videos?.filter(
                (video: any) => video.chapter === chapter.id
              ).map((video: any) => ({
                id: video.id,
                title: video.title,
              }))}
            />
          ))}
          {chapters?.length === 0 && (
            <Empty message="لا يوجد محتوى متاح"/>
          )}
        </View>
      ),
    },
    {
      label: "التفاصيل",
      icon: <Info color={getThemeColors().text.primary} size={24} />,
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
  const navigation = useNavigation<NavigationProp<GuestStackParamList>>();

  const fetchCourse = useCallback(async () => {
    setLoading(true);

    try {
      const { data: courseData, error: courseError } = await supabase
        .from("courses")
        .select("*")
        .eq("id", id)
        .single();

      if (courseError) {
        console.log(courseError);
        return;
      }

      const { data: plansData, error: plansError } = await supabase
        .from("plans")
        .select("*")
        .eq("course_id", id);

      if (plansError) {
        console.log(plansError);
        setCourse(courseData);
        return;
      }

      const planIds = plansData?.map((plan) => plan.id) || [];

      let chaptersData: any[] = [];
      if (planIds.length > 0) {
        const { data: chapters, error: chaptersError } = await supabase
          .from("chapters")
          .select("*")
          .in("plan_id", planIds)
          .order("order", { ascending: true });

        if (chaptersError) {
          console.log(chaptersError);
        } else {
          chaptersData = chapters;
        }
      }

      let videosData: any[] = [];
      const { data: videos, error: videosError } = await supabase
        .from("videos")
        .select("chapter, title, description, id, views")
        .in(
          "chapter",
          chaptersData.map((chapter: any) => chapter.id)
        )
        .eq("free_trial", true)
        .eq("course", id)
        .order("created_at", { ascending: true });

      if (videosError) {
        console.log(videosError);
      } else {
        videosData = videos;
      }

      setCourse(courseData);
      setChapters(chaptersData);
      setVideos(videosData);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1">
      <ScrollView
        className="flex-1 overflow-visible"
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchCourse} />
        }
      >
        {loading ? (
          <View className="flex h-full items-center justify-center">
            <ActivityIndicator
              size="large"
              color={getThemeColors().primary[500]}
            />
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
              <Text className="text-text-primary flex-1 text-right text-2xl font-bold">
                {course?.title}
              </Text>
            </View>
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          </View>
        )}
      </ScrollView>
      <View className="relative">
        {videos?.length > 0 && (
          <Button
            title="مشاهدة"
            className="m-lg"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("WatchPage", { id: videos[0].id });
            }}
            color={getThemeColors().primary[800]}
            contentColor={getThemeColors().white}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
