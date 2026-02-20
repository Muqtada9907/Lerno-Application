import { Logo } from "@/assets/custom-icons";
import Card from "@/components/Cards/CourseCard";
import VideoCard from "@/components/Cards/VideoCard";
import { Carousel } from "@/components/carousel";
import CText from "@/components/CustomTextCom";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { BookOpen, Brain, SearchIcon, Star } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  ListRenderItem,
  Platform,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { MainStackParamList } from "../../../index";

const DEFAULT_STORE_URLS = {
  android:
    "https://play.google.com/store/apps/details?id=com.anonymous.lerno.academy",
  ios: "https://apps.apple.com/iq/app/%D9%85%D9%86%D8%B5%D8%A9-%D9%84%D9%8A%D8%B1%D9%86%D9%88-%D8%A7%D9%84%D8%AA%D8%B9%D9%84%D9%8A%D9%85%D9%8A%D8%A9/id6754507454?l=ar",
};

export default function Home() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingCarousel, setLoadingCarousel] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const [carouselImages, setCarouselImages] = useState<string[]>([]);
  const { type, setType, profile, ratedApp, setRatedApp } = useStore();
  const [lastVideoView, setLastVideoView] = useState<{
    video_id: string;
    video_title: string;
    video_thumbnail: string;
    course_id: string;
    watch_duration: number;
    last_watch_time: number;
    video_duration: number;
  } | null>(null);
  const { width } = useWindowDimensions();
  const numColumns = width >= 768 ? 3 : 1;

  const handleRateApp = () => {
    const storeUrl =
      Platform.OS === "ios"
        ? DEFAULT_STORE_URLS.ios
        : DEFAULT_STORE_URLS.android;
    Linking.openURL(storeUrl);
    setRatedApp(true);
  };

  const fetchLastVideo = useCallback(async () => {
    if (!profile?.id) {
      setLastVideoView(null);
      return;
    }

    try {
      // Fetch the most recent view with video data
      const { data: viewsData, error: viewsError } = await supabase
        .from("views")
        .select(
          `
          video_id,
          watch_duration,
          last_watch_time,
          video_duration,
          videos!inner(
            id,
            title,
            thumbnail,
            course
          )
        `
        )
        .eq("user_id", profile.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (viewsError && viewsError.code !== "PGRST116") {
        console.error("Error fetching last video:", viewsError);
        setLastVideoView(null);
        return;
      }

      if (!viewsData || !viewsData.videos) {
        setLastVideoView(null);
        return;
      }

      const video = viewsData.videos as any;
      const watchDuration = viewsData.watch_duration || 0;
      const lastWatchTime = viewsData.last_watch_time || 0;
      const videoDuration = viewsData.video_duration || 0;

      // Check if video is unfinished (watched less than 90% of the video)
      const isUnfinished =
        videoDuration > 0 &&
        (watchDuration < videoDuration * 0.9 ||
          lastWatchTime < videoDuration * 0.9);

      if (isUnfinished) {
        setLastVideoView({
          video_id: video?.id || "",
          video_title: video?.title || "",
          video_thumbnail: video?.thumbnail || "",
          course_id: video?.course || "",
          watch_duration: watchDuration,
          last_watch_time: lastWatchTime,
          video_duration: videoDuration,
        });
      } else {
        setLastVideoView(null);
      }
    } catch (error) {
      console.error("Error fetching last video:", error);
      setLastVideoView(null);
    }
  }, [profile?.id]);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      await fetchLastVideo();
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .order("home_page_order", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        console.log(error);
      }
      setCourses(data || []);
    } catch (error) {
      console.log(error);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [fetchLastVideo]);

  const fetchCarouselImages = useCallback(async () => {
    try {
      setLoadingCarousel(true);
      await fetchLastVideo();

      const { data, error } = await supabase.storage
        .from("coursesbucket")
        .list("carousel");

      if (error) console.log(error);

      const urls = data
        ?.filter(
          (file: any) =>
            file.name !== ".DS_Store" && file.name !== ".emptyFolderPlaceholder"
        )
        .map(
          (file: any) =>
            supabase.storage
              .from("coursesbucket")
              .getPublicUrl(`carousel/${file.name}`).data.publicUrl
        );

      setCarouselImages(urls || []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoadingCarousel(false);
    }
  }, [fetchLastVideo]);

  useEffect(() => {
    fetchCourses();
    fetchCarouselImages();
  }, [fetchCourses, fetchCarouselImages]);

  return (
    <FlatList
      key={numColumns}
      className="pt-xs"
      contentContainerStyle={{ paddingBottom: 24 }}
      numColumns={numColumns}
      data={useMemo(() => {
        return courses.filter((course) => course.type === type);
      }, [courses, type])}
      keyExtractor={(item) => String(item.id)}
      renderItem={useCallback<ListRenderItem<any>>(
        ({ item, index }) => (
          <Card
            id={item.id}
            image={item.thumbnail}
            title={item.title}
            order={index}
            type={item.type}
            category={item.category}
            className={numColumns > 1 ? "flex-1" : undefined}
          />
        ),
        [numColumns]
      )}
      ListHeaderComponent={useMemo(
        () => (
          <>
            <Carousel content={carouselImages} loading={loadingCarousel} />

            {profile?.created_at && new Date(profile?.created_at) < new Date(Date.now() - 1000 * 60 * 60 * 24 * 14) && !ratedApp && (
              <TouchableOpacity onPress={handleRateApp} className="bg-primary-800 m-md mb-0 p-md rounded-lg items-center justify-center gap-sm">
                <View className="flex-row-reverse items-center gap-sm">
                  <Logo size={30} color={getThemeColors().secondary} />
                  <CText className="text-white text-xl font-fsalbert-bold">
                    قيم تجربتك
                  </CText>
                </View>
                <View className="flex-row items-center gap-sm">
                  <Star size={24} color={getThemeColors().white} />
                  <Star size={24} color={getThemeColors().white} />
                  <Star size={24} color={getThemeColors().white} />
                  <Star size={24} color={getThemeColors().white} />
                  <Star size={24} color={getThemeColors().white} />
                </View>
              </TouchableOpacity>
            )}

            {lastVideoView &&
              (() => {
                // Find course thumbnail as fallback
                const course = courses.find(
                  (c) => c.id === lastVideoView.course_id
                );

                return (
                  <View className="m-md mb-0 bg-primary-500 items-center justify-center rounded-lg">
                    <CText className="text-black text-lg font-fsalbert-bold">
                      استمرار المشاهدة
                    </CText>
                    <VideoCard
                      video={{
                        id: lastVideoView.video_id,
                        title: lastVideoView.video_title,
                        thumbnail: lastVideoView.video_thumbnail,
                      }}
                      currentVideoId={undefined}
                      isViewed={true}
                      hasUrl={true}
                      course={lastVideoView.course_id}
                      fallbackThumbnail={course?.thumbnail || undefined}
                      onPress={() =>
                        navigation.navigate("WatchPage", {
                          id: lastVideoView.video_id,
                          course: lastVideoView.course_id,
                        })
                      }
                    />
                  </View>
                );
              })()}

            <TouchableOpacity
              onPress={() => navigation.navigate("Search" as never)}
              className="bg-background-secondary rounded-lg p-md m-md flex-row items-center gap-sm"
            >
              <CText className="text-text-primary text-right flex-1 font-fsalbert-bold">
                ابحث
              </CText>
              <SearchIcon size={24} color={getThemeColors().text.primary} />
            </TouchableOpacity>

            <View className="flex-row-reverse gap-sm mx-md mb-0">
              <TouchableOpacity
                onPress={() => setType("مهارات")}
                className={`flex-1 border border-dashed rounded-lg pt-md items-center justify-center gap-sm ${type === "مهارات" ? "bg-primary-500" : "bg-background-secondary"}`}
              >
                <Brain
                  size={32}
                  color={
                    type === "مهارات"
                      ? getThemeColors().background.primary
                      : getThemeColors().primary[500]
                  }
                />
                <CText
                  className={`text-center text-lg ${type === "مهارات" ? "text-background-primary" : "text-primary-500"}`}
                >
                  مهارات
                </CText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setType("أكاديمي")}
                className={`flex-1 border border-dashed rounded-lg pt-md items-center justify-center gap-sm ${type === "أكاديمي" ? "bg-secondary" : "bg-background-secondary"}`}
              >
                <BookOpen
                  size={32}
                  color={
                    type === "أكاديمي"
                      ? getThemeColors().background.primary
                      : "#f5b010ff"
                  }
                />
                <CText
                  className={`text-center text-lg ${type === "أكاديمي" ? "text-background-primary" : "text-[#f5b010ff]"}`}
                >
                  جامعات
                </CText>
              </TouchableOpacity>
            </View>
          </>
        ),
        [
          type,
          lastVideoView,
          courses,
          navigation,
          setType,
          carouselImages,
          loadingCarousel,
        ]
      )}
      ListEmptyComponent={useMemo(
        () => (
          <View className="items-center justify-center py-2xl">
            {loading ? (
              <ActivityIndicator />
            ) : (
              <CText className="text-text-secondary text-md">
                لا توجد نتائج
              </CText>
            )}
          </View>
        ),
        [loading]
      )}
      ListFooterComponent={useMemo(
        () =>
          loading ? (
            <View className="py-lg items-center">
              <ActivityIndicator />
            </View>
          ) : null,
        [loading]
      )}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchCourses();
            fetchCarouselImages();
          }}
          tintColor={getThemeColors().primary[500]}
          colors={[getThemeColors().primary[500]]}
        />
      }
    />
  );
}
