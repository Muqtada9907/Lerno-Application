import Card from "@/components/Cards/CourseCard";
import { Carousel } from "@/components/carousel";
import CText from "@/components/CustomTextCom";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { getThemeColors } from "@/theme";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { BookOpen, Brain, SearchIcon } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { MainStackParamList } from "../../../index";

export default function Home() {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingCarousel, setLoadingCarousel] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const [carouselImages, setCarouselImages] = useState<string[]>([]);
  const { type, setType, profile, deviceId, isTester } = useStore();
  const [lastVideo, setLastVideo] = useState<any>(null);
  const { width } = useWindowDimensions();
  const numColumns = width >= 768 ? 2 : 1;

  const fetchLastVideo = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("id", profile?.views?.[profile?.views?.length - 1])
        .single();

      if (error) {
        console.log(error);
      }
      setLastVideo(data);
    } catch (error) {
      console.log(error);
    }
  }, [deviceId, profile?.views]);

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
        ?.filter((file) => file.name !== ".DS_Store" && file.name !== ".emptyFolderPlaceholder")
        .map((file) =>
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
        return courses.filter((course) =>
          course.type === type);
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
            <Carousel
              content={carouselImages}
              loading={loadingCarousel}
            />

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
                className={`flex-1 rounded-lg pt-md items-center justify-center gap-sm ${type === "مهارات" ? "bg-primary-500" : "bg-background-secondary"}`}
              >
                <Brain size={32} color={type === "مهارات" ? getThemeColors().background.primary : getThemeColors().primary[500]} />
                <CText className={`text-center text-lg ${type === "مهارات" ? "text-background-primary" : "text-primary-500"}`}>
                  مهارات
                </CText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setType("أكاديمي")}
                className={`flex-1 rounded-lg pt-md items-center justify-center gap-sm ${type === "أكاديمي" ? "bg-secondary" : "bg-background-secondary"}`}
              >
                <BookOpen size={32} color={type === "أكاديمي" ? getThemeColors().background.primary : "#f5b010ff"} />
                <CText className={`text-center text-lg ${type === "أكاديمي" ? "text-background-primary" : "text-[#f5b010ff]"}`}>
                  جامعات
                </CText>
              </TouchableOpacity>
            </View>
          </>
        ),
        [
          type,
          lastVideo?.id,
          lastVideo?.title,
          profile?.views?.length,
          navigation,
          setType,
          isTester,
          carouselImages,
          loadingCarousel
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
